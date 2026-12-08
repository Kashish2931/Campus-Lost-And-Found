export default function Footer({ admin = false }) {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <span>
          {admin ? '© 2026 Campus Lost & Found — Admin Panel' : '© 2026 Campus Lost & Found'}
        </span>
        <span>
          {admin
            ? 'Campus Lost & Found Administration'
            : 'Lost something? Found something? Let your campus help.'}
        </span>
      </div>
    </footer>
  );
}

