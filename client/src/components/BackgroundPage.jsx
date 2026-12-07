import React, { useState, useEffect } from 'react'
import { apiRequest, fileToBase64 } from '../api'

const FIELDS = [
  ['name', 'Full name', 'Your name'],
  ['headline', 'What do you do?', 'e.g. Computer science student'],
  ['education', 'Education', 'e.g. B.Tech, IIT Delhi'],
  ['experience', 'Experience', 'e.g. Product intern'],
  ['skills', 'Skills', 'e.g. Python, AI, React'],
  ['projects', 'Projects', 'e.g. RAG assistant'],
  ['interests', 'Interests', 'e.g. fintech, AI'],
  ['goal', 'What are you looking for?', 'e.g. An engineering internship']
]

export default function BackgroundPage({
  profile,
  extractedProfile,
  profileConfirmed,
  resumes = [],
  onExtracted,
  onConfirmProfile,
  onActivateResume,
  onToast
}) {
  const [formState, setFormState] = useState(extractedProfile || profile || {})
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [parsing, setParsing] = useState(false)

  useEffect(() => {
    setFormState(extractedProfile || profile || {})
  }, [extractedProfile, profile])

  const needsReview = Boolean(extractedProfile) || !profileConfirmed

  async function handleAnalyze() {
    if (!file) return onToast('Choose a PDF or DOCX first')
    if (file.size > 5 * 1024 * 1024) return onToast('Resume must be under 5 MB')
    setParsing(true)
    try {
      const encoded = await fileToBase64(file)
      const data = await apiRequest('/api/parse', {
        method: 'POST',
        body: JSON.stringify({ file: encoded, filename: file.name })
      })
      const merged = { ...formState }
      for (const [k, v] of Object.entries(data.profile || {})) {
        if (v) merged[k] = v
      }
      setFormState(merged)
      onExtracted(merged, data.resume)
      onToast('Resume parsed and saved to your history. Review and confirm your details before saving.')
    } catch (err) {
      onToast(err.message)
    } finally {
      setParsing(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    onConfirmProfile(formState)
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR BACKGROUND · STEP 1 OF 3</div>
          <h1>Start with your story.</h1>
          <p>Upload your resume or fill in your background manually, then review and confirm your facts.</p>
        </div>
      </div>

      <div className="parser-layout">
        <div>
          <section className="parser-upload">
            <div className="parser-section-top">
              <div>
                <div className="parser-step">01 · RESUME</div>
                <h2>Upload your resume</h2>
                <p>Pull your background details in seconds.</p>
              </div>
              <span className="parser-symbol">↥</span>
            </div>

            <label
              className={`parser-drop ${dragging ? 'dragging' : ''} ${file ? 'file-selected' : ''}`}
              onDragOver={e => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => {
                e.preventDefault()
                setDragging(false)
                if (e.dataTransfer.files?.[0]) setFile(e.dataTransfer.files[0])
              }}
            >
              <span className="parser-drop-icon">{file ? '✓' : '↑'}</span>
              <strong>{file ? file.name : 'Choose a file or drop it here'}</strong>
              <small>PDF or DOCX · Maximum file size: 5 MB</small>
              <input
                type="file"
                accept=".pdf,.docx"
                hidden
                onChange={e => e.target.files?.[0] && setFile(e.target.files[0])}
              />
            </label>

            <button
              type="button"
              className="primary parser-analyze"
              disabled={parsing}
              onClick={handleAnalyze}
            >
              {parsing ? 'Analyzing your resume…' : '✦  Analyze resume'}
            </button>

            <div className="parser-privacy">
              ◈ <span>Resume text is read in memory only to prefill your profile. Only upload material you have permission to share.</span>
            </div>
          </section>

          <div className="parser-tip">
            <span>✦</span>
            <div>
              <strong>No resume handy?</strong>
              <p>Enter your skills, projects, and goals on the right — you can edit them anytime.</p>
            </div>
          </div>

          {resumes.length > 0 && (
            <div className="parser-upload" style={{ marginTop: 14, padding: 18 }}>
              <div className="parser-step">RECENT RESUMES ({resumes.length})</div>
              <div className="resume-list" style={{ marginTop: 10 }}>
                {resumes.slice(0, 3).map(r => (
                  <div className="resume-row" key={r.id} style={{ padding: '10px 12px' }}>
                    <div className="resume-info">
                      <div>
                        <strong style={{ fontSize: 12 }}>{r.originalFilename}</strong>
                        <small>{r.isActive ? 'Active version' : new Date(r.uploadedAt).toLocaleDateString()}</small>
                      </div>
                    </div>
                    {!r.isActive && onActivateResume && (
                      <button type="button" className="outline btn-sm" onClick={() => onActivateResume(r.id)}>
                        Load
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <form className="parser-facts" onSubmit={handleSubmit}>
          <div className="facts-heading">
            <div>
              <div className="parser-step">02 · REVIEW YOUR FACTS</div>
              <h2>What we’ll use</h2>
              <p>Confirm and edit every detail before matching.</p>
            </div>
            <span className={`facts-badge ${needsReview ? 'needs-review' : 'confirmed'}`}>
              {needsReview ? 'Needs review' : '✓ Confirmed'}
            </span>
          </div>

          <div className="facts-grid">
            {FIELDS.map(([key, label, placeholder]) => (
              <label key={key}>
                {label}
                <input
                  name={key}
                  value={formState[key] || ''}
                  placeholder={placeholder}
                  onChange={e => setFormState(prev => ({ ...prev, [key]: e.target.value }))}
                />
              </label>
            ))}
          </div>

          <div className="facts-footer">
            <p>Facts are saved in your workspace and used to explain founder matches.</p>
            <button type="submit" className="primary">Confirm &amp; find founders &nbsp; →</button>
          </div>
        </form>
      </div>
    </>
  )
}
