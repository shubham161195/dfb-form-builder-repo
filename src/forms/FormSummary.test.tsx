import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderSummaryValue } from '@/forms/FormSummary'

describe('renderSummaryValue', () => {
  it('shows saved multi-image and multi-file rows as thumbnails and file icons', () => {
    const imageUrl = 'http://localhost:3000/uploads/image-library/product.png'
    render(
      <>
        {renderSummaryValue([
          { id: 17, url: imageUrl, name: 'product.png', type: 'image/png' },
        ])}
        {renderSummaryValue([
          { id: 'file-1', url: '/uploads/form-uploads/notes.pdf', name: 'Demo Document.pdf', type: 'application/pdf' },
        ])}
      </>,
    )

    const image = document.querySelector('img')
    expect(image).toHaveAttribute('src', imageUrl)
    expect(image).toHaveAttribute('title', 'product.png')
    const documentBadge = screen.getAllByText('FILE').find((badge) => badge.getAttribute('title') === 'Demo Document.pdf')
    expect(documentBadge).toBeTruthy()
    expect(documentBadge).not.toHaveAttribute('hidden')
    expect(screen.queryByText('product.png')).not.toBeInTheDocument()
    expect(screen.queryByText('Demo Document.pdf')).not.toBeInTheDocument()
    expect(screen.queryByText(/Image unavailable/)).not.toBeInTheDocument()
  })
})
