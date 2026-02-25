import os
from openai import OpenAI
import json

class ActingService:
    def __init__(self):
        self.client = None

    def get_client(self):
        if not self.client:
            self.client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))
        return self.client

    def analyze_speakers(self, sentences, context=""):
        client = self.get_client()

        prompt = f"""
        Analyze the following text segments from a book.
        Identify the speaker for each segment.
        Use 'Narrator' for narration.
        For dialogue, identify the character name.
        Also assign a basic emotion (neutral, happy, sad, angry, fear, surprised).

        Return ONLY a JSON array of objects with keys: "index", "speaker", "emotion".

        Text segments:
        {json.dumps([{"index": i, "text": s} for i, s in enumerate(sentences)])}
        """

        try:
            response = client.chat.completions.create(
                model="gpt-3.5-turbo-0125",
                messages=[
                    {"role": "system", "content": "You are a literary analysis AI. Extract speaker and emotion from text."},
                    {"role": "user", "content": prompt}
                ],
                response_format={ "type": "json_object" }
            )
            result = json.loads(response.choices[0].message.content)
            return result.get("segments", [])
        except Exception as e:
            print(f"Acting Analysis Failed: {e}")
            return [{"index": i, "speaker": "Narrator", "emotion": "neutral"} for i, _ in enumerate(sentences)]

acting_service = ActingService()
