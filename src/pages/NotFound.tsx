import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="font-display text-4xl">That page is not on the desk.</p>
        <Link to="/" className="mt-4 inline-block text-pine">
          Back to Keel
        </Link>
      </div>
    </div>
  )
}
