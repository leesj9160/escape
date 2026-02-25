EMOTION_KEYWORDS = {
    "joy": ["happy", "joy", "excited", "laugh", "smile", "delight", "cheerful", "행복", "기쁨", "웃음", "즐거", "신나"],
    "sadness": ["sad", "cry", "tears", "grief", "sorrow", "unhappy", "depressed", "슬픔", "눈물", "울음", "우울", "비참"],
    "anger": ["angry", "furious", "mad", "rage", "irritated", "annoyed", "화", "분노", "짜증", "격분"],
    "fear": ["scared", "fear", "afraid", "terrified", "panic", "horror", "무서", "공포", "두려", "겁"],
}

def analyze_emotion(text):
    text_lower = text.lower()
    scores = {emotion: 0 for emotion in EMOTION_KEYWORDS}

    for emotion, keywords in EMOTION_KEYWORDS.items():
        for keyword in keywords:
            if keyword in text_lower:
                scores[emotion] += 1

    # Return the emotion with the highest score if > 0
    best_emotion = "neutral"
    max_score = 0
    for emotion, score in scores.items():
        if score > max_score:
            max_score = score
            best_emotion = emotion

    return best_emotion

def analyze_text(sentences):
    results = []
    for i, sent in enumerate(sentences):
        emotion = analyze_emotion(sent)
        # Approximate duration estimation (very rough: 15 chars per second? or words per minute)
        # Average reading speed: 150 wpm ~ 2.5 words/sec.
        # English: avg word length 5. Korean: different.
        # Simple heuristic: len(text) / 15 seconds.
        duration = len(sent) / 15.0
        if duration < 1.0: duration = 1.0

        results.append({
            "index": i,
            "text": sent,
            "emotion": emotion,
            "duration_estimate": duration
        })
    return results
