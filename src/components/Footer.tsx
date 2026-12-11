import { Link } from 'react-router-dom'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <strong>Academe</strong>
          <p>
            Multi-tenant learning management software built for platform
            operators and modern education systems.
          </p>
        </div>

        <div className="footer-links">
          <div>
            <h4>Pages</h4>
            <Link to="/">Home</Link>
            <Link to="/about">About Us</Link>
            <Link to="/services">Services</Link>
            <Link to="/pricing">Pricing</Link>
          </div>
          <div>
            <h4>Access</h4>
            <Link to="/login">Log in</Link>
            <Link to="/signup">Sign up</Link>
            <Link to="/contact">Contact Us</Link>
          </div>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {CURRENT_YEAR} Academe LMS. All rights reserved.</span>
        <span>Multi-Tenant SaaS Edition</span>
      </div>
    </footer>
  )
}
