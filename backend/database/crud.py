from sqlalchemy.orm import Session
from . import models

def get_book(db: Session, book_id: str):
    return db.query(models.Book).filter(models.Book.id == book_id).first()

def get_chapters(db: Session, book_id: str):
    return db.query(models.Chapter).filter(models.Chapter.book_id == book_id).all()

def get_chapter(db: Session, chapter_id: int):
    return db.query(models.Chapter).filter(models.Chapter.id == chapter_id).first()

def create_segment(db: Session, segment: models.Segment):
    db.add(segment)
    db.commit()
    db.refresh(segment)
    return segment

def update_chapter_status(db: Session, chapter_id: int, status: str):
    chapter = get_chapter(db, chapter_id)
    if chapter:
        chapter.status = status
        db.commit()
