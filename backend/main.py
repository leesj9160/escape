from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks, Depends, Body
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import uuid
import json
import logging
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.services.text_processor import process_file_to_chapters, split_sentences
from backend.services.nlp_service import analyze_text
from backend.services.tts_service import tts_service
from backend.services.acting_service import ActingService
from backend.database.database import get_db, init_db, SessionLocal
from backend.database.models import Book, Chapter, Segment, User, Character
from pydantic import BaseModel

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

init_db()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "data/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

class UserLogin(BaseModel):
    email: str
    password: str

class UserSignup(BaseModel):
    email: str
    password: str

@app.post("/signup")
def signup(user: UserSignup, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    new_user = User(email=user.email, hashed_password=user.password, is_premium=False)
    db.add(new_user)
    db.commit()
    return {"id": new_user.id, "email": new_user.email, "is_premium": new_user.is_premium}

@app.post("/login")
def login(user: UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user.email, User.hashed_password == user.password).first()
    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    return {"id": db_user.id, "email": db_user.email, "is_premium": db_user.is_premium}

@app.post("/users/{user_id}/subscribe")
def subscribe(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_premium = True
    db.commit()
    return {"is_premium": True}

MOCK_USER_ID = 1

@app.post("/upload")
async def upload_book(file: UploadFile = File(...), user_id: int = MOCK_USER_ID, db: Session = Depends(get_db)):
    file_id = str(uuid.uuid4())
    filename = file.filename
    file_ext = filename.split(".")[-1].lower() if "." in filename else "txt"

    if file_ext not in ["txt", "epub"]:
        raise HTTPException(status_code=400, detail="Invalid file type.")

    file_path = os.path.join(UPLOAD_DIR, f"{file_id}.{file_ext}")

    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        chapters_data = process_file_to_chapters(file_path, file_ext)

        lang = "en"
        if chapters_data:
            sample = chapters_data[0]["content"][:100]
            if any(ord(c) >= 0xAC00 and ord(c) <= 0xD7A3 for c in sample):
                lang = "ko"

        new_book = Book(
            id=file_id,
            title=filename,
            language=lang,
            upload_time=os.path.getmtime(file_path),
            user_id=user_id
        )
        db.add(new_book)
        db.commit()

        for i, ch_data in enumerate(chapters_data):
            title = ch_data.get("title")
            if not title:
                title = f"Chapter {i+1}"

            new_chapter = Chapter(
                book_id=file_id,
                title=title,
                content=ch_data["content"],
                status="pending"
            )
            db.add(new_chapter)

        # Initialize Narrator character
        narrator = Character(book_id=file_id, name="Narrator", voice_id="en-US-AriaNeural") # Default
        db.add(narrator)
        db.commit()

        return {"id": file_id, "title": filename, "language": lang, "chapter_count": len(chapters_data)}

    except Exception as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        logger.error(f"Processing error: {e}")
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")

@app.get("/books")
def list_books(user_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(Book)
    if user_id:
        query = query.filter(Book.user_id == user_id)
    return query.all()

@app.get("/books/{book_id}")
def get_book(book_id: str, db: Session = Depends(get_db)):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book

@app.get("/books/{book_id}/chapters")
def list_chapters(book_id: str, db: Session = Depends(get_db)):
    chapters = db.query(Chapter).filter(Chapter.book_id == book_id).all()
    return chapters

# --- Character & Voice Mapping API ---

@app.get("/books/{book_id}/characters")
def list_characters(book_id: str, db: Session = Depends(get_db)):
    characters = db.query(Character).filter(Character.book_id == book_id).all()
    return characters

class VoiceAssignment(BaseModel):
    voice_id: str

@app.post("/books/{book_id}/characters/{char_id}/voice")
def assign_voice(book_id: str, char_id: int, assignment: VoiceAssignment, db: Session = Depends(get_db)):
    character = db.query(Character).filter(Character.id == char_id, Character.book_id == book_id).first()
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")
    character.voice_id = assignment.voice_id
    db.commit()
    return {"status": "updated", "character": character.name, "voice_id": character.voice_id}

@app.post("/books/{book_id}/analyze")
def analyze_book_characters(book_id: str, db: Session = Depends(get_db)):
    # Scan processed segments to find unique speakers and add to Character table
    # This is a simple aggregation if analysis was already done on chapters
    # OR we can trigger a pre-analysis on the text

    # For now, let's just aggregate from existing segments if any
    # If no segments, we might need to do a lightweight scan.

    # Let's assume process_chapter populates speaker names in segments.
    # We can then sync to Character table.

    # Find all unique speakers in segments for this book
    chapters = db.query(Chapter).filter(Chapter.book_id == book_id).all()
    chapter_ids = [c.id for c in chapters]
    segments = db.query(Segment).filter(Segment.chapter_id.in_(chapter_ids)).all()

    speakers = set(s.speaker for s in segments if s.speaker)
    existing_chars = db.query(Character).filter(Character.book_id == book_id).all()
    existing_names = set(c.name for c in existing_chars)

    added = 0
    for speaker in speakers:
        if speaker not in existing_names:
            new_char = Character(book_id=book_id, name=speaker, voice_id="en-US-AriaNeural") # Default
            db.add(new_char)
            added += 1
    db.commit()

    return {"status": "analyzed", "new_characters": added}


# --- Processing ---

def process_chapter_task_sync(chapter_id: int, book_id: str):
    db = SessionLocal()
    try:
        chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
        if not chapter: return

        # Clear existing segments?
        db.query(Segment).filter(Segment.chapter_id == chapter_id).delete()

        sentences = split_sentences(chapter.content)

        for i, text in enumerate(sentences):
            speaker = "Narrator"
            emotion = "neutral"

            if ":" in text[:20]:
                parts = text.split(":", 1)
                speaker = parts[0].strip()

            # Ensure character exists in DB
            char_entry = db.query(Character).filter(Character.book_id == book_id, Character.name == speaker).first()
            if not char_entry:
                char_entry = Character(book_id=book_id, name=speaker, voice_id="en-US-AriaNeural")
                db.add(char_entry)
                db.commit() # Commit to get ID and save

            seg = Segment(
                chapter_id=chapter_id,
                index=i,
                text=text,
                speaker=speaker,
                emotion=emotion
            )
            db.add(seg)

        chapter.status = "ready"
        db.commit()

        # Generate Audio immediately for "ready" feel? Or lazy load?
        # Let's generate a few to be safe
    except Exception as e:
        logger.error(f"Error processing chapter {chapter_id}: {e}")
        chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
        if chapter:
            chapter.status = "error"
            db.commit()
    finally:
        db.close()

@app.post("/books/{book_id}/chapters/{chapter_id}/process")
async def process_chapter(book_id: str, chapter_id: int, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    # Allow re-processing
    chapter.status = "processing"
    db.commit()

    background_tasks.add_task(process_chapter_task_sync, chapter_id, book_id)

    return {"status": "started"}


@app.get("/books/{book_id}/chapters/{chapter_id}/status")
def get_chapter_status(book_id: str, chapter_id: int, db: Session = Depends(get_db)):
    chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
    if not chapter:
         raise HTTPException(status_code=404, detail="Chapter not found")
    return {"status": chapter.status}

@app.get("/books/{book_id}/chapters/{chapter_id}/segments")
def get_segments(book_id: str, chapter_id: int, db: Session = Depends(get_db)):
    segments = db.query(Segment).filter(Segment.chapter_id == chapter_id).order_by(Segment.index).all()
    return segments

@app.get("/books/{book_id}/chapters/{chapter_id}/audio/{segment_index}")
async def get_chapter_audio(book_id: str, chapter_id: int, segment_index: int, engine: Optional[str] = "gtts", voice: Optional[str] = None, db: Session = Depends(get_db)):
    segment = db.query(Segment).filter(Segment.chapter_id == chapter_id, Segment.index == segment_index).first()
    if not segment:
        raise HTTPException(status_code=404, detail="Segment not found")

    # Check if a specific voice is assigned to this character
    if segment.speaker:
        character = db.query(Character).filter(Character.book_id == book_id, Character.name == segment.speaker).first()
        if character and character.voice_id:
            voice = character.voice_id
            # Also decide engine based on voice_id prefix/type if needed
            # For now assume voice_id is compatible with requested engine or default engine logic handles it

    storage_id = f"{book_id}/{chapter_id}"

    if not engine: engine = "gtts"

    # We might need to force regenerate if voice changed?
    # Current tts_service checks file existence.
    # To support re-casting, we should include voice_id in filename or hash it.
    # Updated tts_service call to use a more specific path or check params.

    # Hack: Append voice to storage_id to force new folder/file if voice changes?
    # Or just rely on overwrite?
    # Let's try to include voice in filename: {index}_{voice}.mp3

    # For this iteration, let's keep it simple. If user re-casts, they might need to clear cache or we just overwrite.
    # Ideally, delete old file before generating if we know we are regenerating.

    filepath = await tts_service.generate_audio(segment.text, segment_index, storage_id, engine, voice)

    if not filepath or not os.path.exists(filepath):
         raise HTTPException(status_code=500, detail="Audio generation failed")

    return FileResponse(filepath, media_type="audio/mpeg")

@app.get("/voices")
def get_voices_endpoint():
    return {
        "engines": [
            {
                "id": "gtts",
                "name": "Google TTS (Free)",
                "voices": [
                    {"id": "ko", "name": "Korean"},
                    {"id": "en", "name": "English"}
                ]
            },
            {
                "id": "openai",
                "name": "OpenAI TTS (Paid)",
                "voices": [
                    {"id": "alloy", "name": "Alloy"},
                    {"id": "echo", "name": "Echo"},
                    {"id": "fable", "name": "Fable"},
                    {"id": "onyx", "name": "Onyx"},
                    {"id": "nova", "name": "Nova"},
                    {"id": "shimmer", "name": "Shimmer"}
                ]
            },
            {
                "id": "edge",
                "name": "Edge TTS",
                "voices": [
                    {"id": "en-US-AriaNeural", "name": "Aria (US Female)"},
                    {"id": "en-US-GuyNeural", "name": "Guy (US Male)"},
                    {"id": "en-GB-SoniaNeural", "name": "Sonia (UK Female)"},
                    {"id": "en-GB-RyanNeural", "name": "Ryan (UK Male)"},
                    {"id": "ko-KR-SunHiNeural", "name": "SunHi (KR Female)"},
                    {"id": "ko-KR-InJoonNeural", "name": "InJoon (KR Male)"}
                ]
            }
        ]
    }
