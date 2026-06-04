'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

export default function AdminPage() {
  const [photos, setPhotos] = useState([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    loadPhotos()
  }, [])

  async function loadPhotos() {
    const res = await fetch('/api/photos')
    const data = await res.json()
    if (Array.isArray(data)) setPhotos(data)
  }

  async function handleUpload(e) {
    const files = Array.from(e.target.files)
    if (!files.length) return
    setUploading(true)
    setError(null)

    try {
      for (const file of files) {
        const mimeToExt = {
          'image/jpeg': 'jpg',
          'image/jpg': 'jpg',
          'image/png': 'png',
          'image/heic': 'heic',
          'image/heif': 'heif',
          'image/webp': 'webp',
        }
        const ext = mimeToExt[file.type] || file.name.split('.').pop() || 'jpg'
        const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

        const { error: uploadError } = await supabase.storage
          .from('photos')
          .upload(filename, file, { contentType: file.type, upsert: false })

        if (uploadError) throw new Error(uploadError.message)

        const { data: { publicUrl } } = supabase.storage
          .from('photos')
          .getPublicUrl(filename)

        const res = await fetch('/api/photos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: publicUrl }),
        })
        if (!res.ok) throw new Error('Failed to save photo URL')
      }
      await loadPhotos()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      fileInputRef.current.value = ''
    }
  }

  async function handleDelete(photo) {
    if (!confirm('Remove this photo?')) return
    await fetch('/api/photos', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: photo.id, url: photo.url }),
    })
    setPhotos(prev => prev.filter(p => p.id !== photo.id))
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#F5F0E8',
      padding: '32px',
      fontFamily: 'system-ui, sans-serif',
    }}>
      <h1 style={{ color: '#3D3530', fontSize: '24px', fontWeight: '600', marginBottom: '8px' }}>
        Screensaver Photos
      </h1>
      <p style={{ color: '#8C7B75', fontSize: '14px', marginBottom: '24px' }}>
        {photos.length} photo{photos.length !== 1 ? 's' : ''} uploaded
      </p>

      <div style={{ marginBottom: '32px' }}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleUpload}
          style={{ display: 'none' }}
        />
        <button
          onClick={() => fileInputRef.current.click()}
          disabled={uploading}
          style={{
            background: '#C4674F',
            color: '#fff',
            border: 'none',
            borderRadius: '10px',
            padding: '10px 24px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: uploading ? 'wait' : 'pointer',
            opacity: uploading ? 0.7 : 1,
          }}
        >
          {uploading ? 'Uploading...' : 'Upload Photos'}
        </button>
        {error && <p style={{ color: '#C4674F', marginTop: '8px', fontSize: '13px' }}>{error}</p>}
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
        gap: '12px',
      }}>
        {photos.map(photo => (
          <div key={photo.id} style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', aspectRatio: '4/3', background: '#E8E0D8' }}>
            <img
              src={photo.url}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
            <button
              onClick={() => handleDelete(photo)}
              style={{
                position: 'absolute',
                top: '6px',
                right: '6px',
                background: 'rgba(0,0,0,0.6)',
                color: '#fff',
                border: 'none',
                borderRadius: '50%',
                width: '28px',
                height: '28px',
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >×</button>
          </div>
        ))}
      </div>
    </div>
  )
}