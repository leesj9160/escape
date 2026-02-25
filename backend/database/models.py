from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Text, Float
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()

class User(Base):
    __tablename__ = 'users'
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    is_premium = Column(Boolean, default=False)
    books = relationship("Book", back_populates="user")

class Book(Base):
    __tablename__ = 'books'
    id = Column(String, primary_key=True, index=True)
    title = Column(String)
    language = Column(String)
    upload_time = Column(Float)
    user_id = Column(Integer, ForeignKey('users.id'))
    user = relationship("User", back_populates="books")
    chapters = relationship("Chapter", back_populates="book")
    characters = relationship("Character", back_populates="book")

class Character(Base):
    __tablename__ = 'characters'
    id = Column(Integer, primary_key=True, index=True)
    book_id = Column(String, ForeignKey('books.id'))
    name = Column(String)
    voice_id = Column(String, default="en-US-AriaNeural") # Default voice
    book = relationship("Book", back_populates="characters")

class Chapter(Base):
    __tablename__ = 'chapters'
    id = Column(Integer, primary_key=True, index=True)
    book_id = Column(String, ForeignKey('books.id'))
    title = Column(String)
    content = Column(Text)
    status = Column(String, default="pending")
    segments = relationship("Segment", back_populates="chapter")
    book = relationship("Book", back_populates="chapters")

class Segment(Base):
    __tablename__ = 'segments'
    id = Column(Integer, primary_key=True, index=True)
    chapter_id = Column(Integer, ForeignKey('chapters.id'))
    index = Column(Integer)
    text = Column(Text)
    speaker = Column(String, default="Narrator")
    emotion = Column(String, default="neutral")
    audio_path = Column(String, nullable=True)
    chapter = relationship("Chapter", back_populates="segments")
