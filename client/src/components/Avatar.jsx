import React from 'react'
import { initials } from '../api'

export default function Avatar({ founder, className = 'avatar' }) {
  return (
    <div className={`${className} ${founder.color || 'lavender'}`}>
      {founder.image ? <img src={founder.image} alt={founder.name} /> : initials(founder.name)}
    </div>
  )
}
