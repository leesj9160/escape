import React, { useEffect, useState, useRef, useLayoutEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getChapters, getSegments, getChapterAudioUrl, processChapter, getChapterStatus } from '../api';
import useStore from '../store';

const Reader = () => {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const { settings, bookProgress, setBookProgress } = useStore();

  const [chapters, setChapters] = useState([]);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [segments, setSegments] = useState([]);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processingStatus, setProcessingStatus] = useState("pending");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const audioRef = useRef(null);
  const statusIntervalRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    getChapters(bookId).then(res => {
      setChapters(res.data);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      navigate('/');
    });
  }, [bookId, navigate]);

  useEffect(() => {
    if (chapters.length === 0) return;

    const chapter = chapters[currentChapterIndex];
    if (!chapter) return;

    setProcessingStatus(chapter.status);

    if (chapter.status === 'ready') {
      loadSegments(chapter.id);
    } else {
      setSegments([]);
      if (chapter.status === 'processing') {
          pollStatus(chapter.id);
      }
    }

    return () => clearInterval(statusIntervalRef.current);
  }, [currentChapterIndex, chapters]);

  const loadSegments = (chapterId) => {
      getSegments(bookId, chapterId).then(res => {
          setSegments(res.data);
          setCurrentSegmentIndex(0);
      });
  };

  const pollStatus = (chapterId) => {
      if (statusIntervalRef.current) clearInterval(statusIntervalRef.current);
      statusIntervalRef.current = setInterval(() => {
          getChapterStatus(bookId, chapterId).then(res => {
              if (res.data.status === 'ready') {
                  setProcessingStatus('ready');
                  clearInterval(statusIntervalRef.current);
                  loadSegments(chapterId);

                  setChapters(prev => {
                      const newChapters = [...prev];
                      if (newChapters[currentChapterIndex]) {
                          newChapters[currentChapterIndex].status = 'ready';
                      }
                      return newChapters;
                  });
              } else if (res.data.status === 'error') {
                  setProcessingStatus('error');
                  clearInterval(statusIntervalRef.current);
              }
          });
      }, 2000);
  };

  const handleProcessChapter = () => {
      const chapter = chapters[currentChapterIndex];
      processChapter(bookId, chapter.id).then(() => {
          setProcessingStatus('processing');
          pollStatus(chapter.id);
      }).catch(err => {
          alert('Failed to start processing');
      });
  };

  useEffect(() => {
    if (segments.length > 0 && isPlaying) {
      playSegment(currentSegmentIndex);
    }
  }, [currentSegmentIndex, isPlaying, settings.engine, settings.voice, segments.length]);

  const playSegment = (index) => {
    if (!audioRef.current || index >= segments.length) return;

    const chapter = chapters[currentChapterIndex];
    if (!chapter) return;

    const url = getChapterAudioUrl(bookId, chapter.id, segments[index].index, settings.engine, settings.voice);

    if (audioRef.current.src !== url) {
        audioRef.current.src = url;
        audioRef.current.playbackRate = settings.speed;
        audioRef.current.play().catch(e => {
            console.error("Playback failed", e);
            setIsPlaying(false);
        });
    } else {
         if (audioRef.current.paused) {
             audioRef.current.playbackRate = settings.speed;
             audioRef.current.play().catch(e => console.error(e));
         }
    }
  };

  const handleAudioEnded = () => {
    if (currentSegmentIndex < segments.length - 1) {
      setCurrentSegmentIndex(prev => prev + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    if (segments.length === 0) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      playSegment(currentSegmentIndex);
    }
  };

  useLayoutEffect(() => {
     if (scrollRef.current) {
       const activeEl = scrollRef.current.querySelector('.active-segment');
       if (activeEl) {
         activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
       }
     }
  }, [currentSegmentIndex, segments]);

  if (loading) return <div>Loading...</div>;
  if (chapters.length === 0) return <div>No chapters found.</div>;

  const currentChapter = chapters[currentChapterIndex];

  return (
    <div style={{ display: 'flex', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <div style={{
          width: '250px',
          background: '#222',
          borderRight: '1px solid #333',
          display: isSidebarOpen ? 'block' : 'none',
          position: 'absolute',
          height: '100%',
          zIndex: 10,
          overflowY: 'auto',
          top: 0
      }}>
          <div style={{ padding: '10px', fontWeight: 'bold', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', color: 'white' }}>
              <span>Chapters</span>
              <button onClick={() => setIsSidebarOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>✕</button>
          </div>
          {chapters.map((ch, i) => (
              <div
                  key={ch.id}
                  onClick={() => { setCurrentChapterIndex(i); setIsSidebarOpen(false); }}
                  style={{
                      padding: '10px',
                      cursor: 'pointer',
                      background: i === currentChapterIndex ? '#333' : 'transparent',
                      color: ch.status === 'ready' ? '#fff' : '#888',
                      borderBottom: '1px solid #2a2a2a'
                  }}
              >
                  {ch.title} {ch.status === 'ready' ? '✓' : ''}
              </div>
          ))}
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div style={{ padding: '10px', borderBottom: '1px solid #333', display: 'flex', alignItems: 'center', background: '#1a1a1a', color: 'white' }}>
            <button onClick={() => setIsSidebarOpen(true)} style={{ marginRight: '10px', background: '#333', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}>☰</button>
            <h3 style={{ margin: 0, fontSize: '1em' }}>{currentChapter?.title}</h3>
            <span style={{ marginLeft: 'auto', fontSize: '0.8em', color: processingStatus === 'ready' ? '#4caf50' : '#ff9800', textTransform: 'uppercase' }}>{processingStatus}</span>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }} ref={scrollRef}>
            {processingStatus !== 'ready' && (
                <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    {processingStatus === 'processing' ? (
                        <div style={{ textAlign: 'center' }}>
                            <div className="spinner"></div>
                            <p>Analyzing and generating audio...</p>
                            <p style={{ fontSize: '0.8em', color: '#888' }}>This may take a minute.</p>
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center' }}>
                            <p>This chapter has not been processed yet.</p>
                            <button onClick={handleProcessChapter} style={{ background: '#646cff', color: 'white', padding: '10px 20px', fontSize: '1.1em', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                                Process Chapter
                            </button>
                        </div>
                    )}
                </div>
            )}

            {processingStatus === 'ready' && segments.map((seg, i) => (
                <div
                    key={i}
                    className={i === currentSegmentIndex ? 'active-segment' : ''}
                    style={{
                        marginBottom: '15px',
                        padding: '15px',
                        borderRadius: '8px',
                        backgroundColor: i === currentSegmentIndex ? 'rgba(100, 108, 255, 0.1)' : 'transparent',
                        borderLeft: i === currentSegmentIndex ? '4px solid #646cff' : '4px solid transparent',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s'
                    }}
                    onClick={() => { setCurrentSegmentIndex(i); setIsPlaying(true); }}
                >
                    {seg.speaker !== 'Narrator' && (
                        <div style={{
                            display: 'block',
                            fontSize: '0.8em',
                            fontWeight: 'bold',
                            color: seg.speaker === 'Harry' ? '#ffd700' : '#a8a8a8',
                            marginBottom: '5px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                        }}>
                            {seg.speaker}
                        </div>
                    )}
                    <span style={{ color: i === currentSegmentIndex ? '#fff' : '#ccc', lineHeight: '1.6' }}>
                        {seg.text}
                    </span>
                </div>
            ))}
        </div>

        {processingStatus === 'ready' && (
            <div style={{ padding: '20px', background: '#222', display: 'flex', justifyContent: 'center', gap: '20px', borderTop: '1px solid #333' }}>
                 <button
                    onClick={() => {
                        if (currentSegmentIndex > 0) {
                            setCurrentSegmentIndex(prev => prev - 1);
                            setIsPlaying(true);
                        }
                    }}
                    style={{ background: '#333', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '4px', cursor: 'pointer' }}
                 >
                    Prev
                 </button>
                <button onClick={togglePlay} style={{ fontSize: '1.2em', padding: '10px 40px', background: '#646cff', color: 'white', border: 'none', borderRadius: '30px', cursor: 'pointer' }}>
                    {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                    onClick={() => {
                        if (currentSegmentIndex < segments.length - 1) {
                            setCurrentSegmentIndex(prev => prev + 1);
                            setIsPlaying(true);
                        }
                    }}
                    style={{ background: '#333', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '4px', cursor: 'pointer' }}
                 >
                    Next
                 </button>
            </div>
        )}
      </div>

      <audio
        ref={audioRef}
        onEnded={handleAudioEnded}
        onError={(e) => { console.error("Audio Error", e); setIsPlaying(false); }}
        style={{ display: 'none' }}
      />
    </div>
  );
};

export default Reader;
