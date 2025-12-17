import React, { useEffect, useState, useCallback } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = () => {
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState('');
  const [linksText, setLinksText] = useState('');
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [expandedProject, setExpandedProject] = useState(null);
  const navigate = useNavigate();

  const fetchProjects = useCallback(async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      }
    }
  }, [navigate]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    const linksArray = linksText.split(',').map(l => l.trim()).filter(Boolean);
    
    try {
      await api.post('/projects', { name, links: linksArray });
      setName('');
      setLinksText('');
      fetchProjects();
    } catch (err) {
      alert(err.response?.data?.msg || 'Error analyzing links');
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      return;
    }

    setDeletingId(id);
    try {
      await api.delete(`/projects/${id}`);
      fetchProjects();
    } catch (err) {
      alert(err.response?.data?.msg || 'Error deleting project');
    } finally {
      setDeletingId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const getSentimentColor = (sentiment) => {
    const s = sentiment?.toLowerCase();
    if (s === 'positive') return 'success';
    if (s === 'negative') return 'danger';
    return 'neutral';
  };

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="container">
          <div className="header-content">
            <div className="header-brand">
              <h1>News Perspective Analyzer</h1>
              <p className="text-muted">Compare perspectives across multiple news sources</p>
            </div>
            <button onClick={handleLogout} className="btn btn-ghost">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="container">
          {/* Create Project Form */}
          <div className="section">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Analyze New Topic</h3>
                <p className="card-subtitle">Enter a project name and paste links to news articles you want to compare</p>
              </div>
              
              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label className="form-label">Project Name</label>
                  <input 
                    type="text"
                    className="form-input" 
                    placeholder="e.g., Election Coverage 2024"
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Article Links</label>
                  <textarea 
                    className="form-textarea" 
                    placeholder="Paste article URLs separated by commas&#10;&#10;Example:&#10;https://example.com/article1,&#10;https://example.com/article2"
                    value={linksText} 
                    onChange={e => setLinksText(e.target.value)} 
                    required
                  />
                  <div className="form-hint">Separate multiple URLs with commas</div>
                </div>

                <button 
                  type="submit"
                  disabled={loading} 
                  className="btn btn-primary"
                >
                  {loading ? (
                    <>
                      <span className="spinner"></span>
                      Analyzing with AI...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                      </svg>
                      Analyze Links
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Projects List */}
          <div className="section">
            <div className="section-header">
              <h3>Your Projects</h3>
              <span className="badge badge-primary">{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span>
            </div>

            {projects.length === 0 ? (
              <div className="card empty-state">
                <div className="empty-state-icon">📰</div>
                <h4>No projects yet</h4>
                <p className="text-muted">Create your first analysis above to get started</p>
              </div>
            ) : (
              <div className="projects-grid">
                {projects.map(proj => (
                  <div key={proj._id} className="project-card card">
                    <div className="project-card-header">
                      <div>
                        <h4 className="project-title">{proj.name}</h4>
                        <p className="project-date text-muted">
                          {new Date(proj.createdAt).toLocaleDateString('en-US', { 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                          })}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDelete(proj._id)}
                        disabled={deletingId === proj._id}
                        className="btn btn-icon btn-danger"
                        title="Delete project"
                      >
                        {deletingId === proj._id ? (
                          <span className="spinner"></span>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                          </svg>
                        )}
                      </button>
                    </div>

                    {/* Analysis Results */}
                    {proj.analysis && (
                      <div className="analysis-results">
                        {proj.analysis.error && (
                          <div className="alert alert-error">
                            <strong>Analysis Error:</strong> {proj.analysis.error}
                          </div>
                        )}

                        {proj.analysis.topics && proj.analysis.topics.length > 0 && (
                          <div className="topics-section">
                            <h5 className="section-title">Topics Detected</h5>
                            <div className="topics-list">
                              {proj.analysis.topics.map((topic, idx) => (
                                <span key={idx} className="badge badge-primary">{topic}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        {proj.analysis.comparison && proj.analysis.comparison.length > 0 && (
                          <div className="comparison-section">
                            <div className="section-title-bar">
                              <h5 className="section-title">Perspective Analysis</h5>
                              <button 
                                className="btn-expand"
                                onClick={() => setExpandedProject(expandedProject === proj._id ? null : proj._id)}
                              >
                                {expandedProject === proj._id ? 'Show less' : 'Show more'}
                              </button>
                            </div>
                            
                            <div className={`comparison-list ${expandedProject === proj._id ? 'expanded' : ''}`}>
                              {proj.analysis.comparison.map((comp, idx) => (
                                <div key={idx} className="comparison-item">
                                  <h6 className="comparison-topic">{comp.topic}</h6>
                                  <div className="sentiments-list">
                                    {comp.sentiments && comp.sentiments.map((s, i) => (
                                      <div key={i} className="sentiment-item">
                                        <div className="sentiment-header">
                                          <span className={`badge badge-${getSentimentColor(s.sentiment)}`}>
                                            {s.sentiment?.toUpperCase() || 'NEUTRAL'}
                                          </span>
                                        </div>
                                        <p className="sentiment-perspective">{s.perspective}</p>
                                        <a 
                                          href={s.source} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="sentiment-source"
                                        >
                                          {s.source}
                                        </a>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {!proj.analysis.error && 
                         (!proj.analysis.topics || proj.analysis.topics.length === 0) && 
                         (!proj.analysis.comparison || proj.analysis.comparison.length === 0) && (
                          <p className="text-muted text-center">No analysis data available</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
