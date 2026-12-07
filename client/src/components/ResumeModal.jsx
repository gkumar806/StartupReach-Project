import React, { useState } from 'react'
import { apiRequest, fileToBase64 } from '../api'

export default function ResumeModal({ profile, onExtracted, onClose, onToast }) {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleAnalyze() {
    if (!file) return onToast('Choose a PDF or DOCX first')
    if (file.size > 5 * 1024 * 1024) return onToast('Resume must be under 5 MB')
    setLoading(true)
    try {
      const encoded = await fileToBase64(file)
      const data = await apiRequest('/api/parse', {
        method: 'POST',
        body: JSON.stringify({ file: encoded, filename: file.name })
      })
      const merged = {
        ...profile,
        ...Object.fromEntries(Object.entries(data.profile || {}).filter(([, val]) => val))
      }
      onExtracted(merged, data.resume)
      onToast('Resume parsed and saved to your history. Review and confirm your details before saving.')
    } catch (err) {
      onToast(err.message)
      setLoading(false)
    }
  }

  return (
    <div className="modal" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-card">
        <div className="upload-modal">
          <button type="button" className="close" onClick={onClose}>✕</button>
          <div className="upload-heading-icon">✦</div>
          <h2>Upload Your Resume</h2>
          <p>
            Extract your education, experience, and skills for tailored founder matching.
            <br />
            Supported: PDF (.pdf), Word (.docx) · Maximum file size: 5 MB
          </p>

          <label className={`drop-zone ${file ? 'file-selected' : ''}`}>
            <span className="drop-icon">{file ? '✓' : '↑'}</span>
            <strong>{file ? 'File Selected' : 'Choose your resume'}</strong>
            <small>{file ? file.name : 'Click to browse files'}</small>
            <input
              type="file"
              accept=".pdf,.docx"
              hidden
              onChange={e => e.target.files?.[0] && setFile(e.target.files[0])}
            />
          </label>

          <div className="upload-info">
            <h3>What We'll Extract</h3>
            <div>
              <span>✦ Education &amp; Experience<small>Degrees, internships, and roles</small></span>
              <span>✦ Skills &amp; Projects<small>Technical stack and what you build</small></span>
            </div>
          </div>

          <button type="button" className="primary full" disabled={loading} onClick={handleAnalyze}>
            {loading ? 'Analyzing Resume…' : 'Analyze Resume  →'}
          </button>

          <p className="tiny" style={{ marginTop: 12 }}>
            Review and edit all extracted details before saving.
          </p>
        </div>
      </div>
    </div>
  )
}
