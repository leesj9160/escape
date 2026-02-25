import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const signup = (email, password) => api.post('/signup', { email, password });
export const login = (email, password) => api.post('/login', { email, password });
export const subscribe = (userId) => api.post(`/users/${userId}/subscribe`);

export const uploadBook = (file, userId) => {
    const formData = new FormData();
    formData.append('file', file);
    // userId is currently mock handled or could be passed if API updated, currently API uses default or could accept query param
    // But our API endpoint signature is: async def upload_book(file: UploadFile = File(...), user_id: int = MOCK_USER_ID, ...)
    // So we can pass user_id as query param if needed, or rely on auth header if we had full JWT.
    // For now, let's just pass user_id as query param to keep it simple with our mock setup.
    return api.post(`/upload?user_id=${userId}`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
};

export const getBooks = (userId) => api.get(`/books?user_id=${userId}`);
export const getBook = (id) => api.get(`/books/${id}`);
export const getChapters = (bookId) => api.get(`/books/${bookId}/chapters`);
export const processChapter = (bookId, chapterId) => api.post(`/books/${bookId}/chapters/${chapterId}/process`);
export const getChapterStatus = (bookId, chapterId) => api.get(`/books/${bookId}/chapters/${chapterId}/status`);
export const getSegments = (bookId, chapterId) => api.get(`/books/${bookId}/chapters/${chapterId}/segments`);
export const getVoices = () => api.get('/voices');

export const getChapterAudioUrl = (bookId, chapterId, segmentIndex, engine, voice) =>
    `${API_BASE_URL}/books/${bookId}/chapters/${chapterId}/audio/${segmentIndex}?engine=${engine}&voice=${voice || ''}`;

export default api;
