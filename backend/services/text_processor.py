import ebooklib
from ebooklib import epub
from bs4 import BeautifulSoup
from spacy.lang.en import English
from spacy.lang.ko import Korean
import re

# Initialize lightweight sentencizers
try:
    nlp_en = English()
    nlp_en.add_pipe("sentencizer")

    nlp_ko = Korean()
    nlp_ko.add_pipe("sentencizer")
except Exception as e:
    print(f"Warning: Spacy initialization failed: {e}")
    nlp_en = None
    nlp_ko = None

def extract_chapters_from_epub(file_path):
    try:
        book = epub.read_epub(file_path)
        chapters = []
        for item in book.get_items():
            if item.get_type() == ebooklib.ITEM_DOCUMENT:
                soup = BeautifulSoup(item.get_content(), 'html.parser')
                text = soup.get_text().strip()
                # Basic heuristic to identify chapter title?
                # For now, just use item id or name as title if not found in text
                title = item.get_name()
                if text:
                    chapters.append({"title": title, "content": text})
        return chapters
    except Exception as e:
        print(f"Error reading EPUB: {e}")
        return []

def split_sentences_regex(text):
    text = re.sub(r'\s+', ' ', text).strip()
    return re.split(r'(?<=[.?!])\s+', text)

def split_sentences(text, language="en"):
    text = re.sub(r'\s+', ' ', text).strip()

    if not text:
        return []

    nlp = nlp_ko if language == "ko" else nlp_en

    if nlp:
        try:
            doc = nlp(text[:1000000])
            sentences = [sent.text.strip() for sent in doc.sents if sent.text.strip()]
            return sentences
        except Exception as e:
            print(f"Spacy splitting failed: {e}, falling back to regex")
            return split_sentences_regex(text)
    else:
        return split_sentences_regex(text)

def process_file_to_chapters(file_path, file_type):
    if file_type == "epub":
        return extract_chapters_from_epub(file_path)
    else:
        # For txt, split by some delimiter or just treat as one chapter
        with open(file_path, "r", encoding="utf-8") as f:
            text = f.read()
        return [{"title": "Chapter 1", "content": text}]
