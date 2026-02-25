import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBooks, uploadBook } from '../api';

const Library = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = () => {
    getBooks().then(res => {
      setBooks(res.data);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  };

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    uploadBook(file).then(() => {
      setUploading(false);
      fetchBooks();
    }).catch(err => {
      console.error(err);
      alert('Upload failed');
      setUploading(false);
    });
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div style={{ padding: '20px' }}>
      <h1>Library</h1>

      <div style={{ marginBottom: '20px', padding: '20px', background: '#2a2a2a', borderRadius: '8px' }}>
        <h3>Upload New Book</h3>
        <input type="file" accept=".txt,.epub" onChange={handleUpload} disabled={uploading} />
        {uploading && <span style={{ marginLeft: '10px' }}>Uploading and processing...</span>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
        {books.map(book => (
          <Link to={`/reader/${book.id}`} key={book.id} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div style={{
              border: '1px solid #444',
              borderRadius: '8px',
              padding: '20px',
              background: '#333',
              height: '150px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transition: 'transform 0.2s',
              cursor: 'pointer'
            }}>
              <h3 style={{ margin: '0 0 10px 0', fontSize: '1.1em', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{book.title}</h3>
              <div style={{ fontSize: '0.8em', color: '#aaa' }}>
                <p>Language: {book.language}</p>
                <p>Sentences: {book.sentence_count}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {books.length === 0 && !loading && (
        <p style={{ marginTop: '20px', color: '#666' }}>No books found. Upload one to get started.</p>
      )}
    </div>
  );
};

export default Library;
