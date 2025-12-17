import useTestStore from '../../stores/testStore'
import './Footer.css'

export default function Footer() {
  const { isActive } = useTestStore()

  return (
    <footer className={`footer ${isActive ? 'footer--faded' : ''}`}>
      <div className="footer-content">
        <div className="hotkey-hints">
          <span className="hotkey">
            <kbd>shift</kbd> + <kbd>enter</kbd>
            <span className="hotkey-desc">restart</span>
          </span>
          <span className="hotkey">
            <kbd>esc</kbd>
            <span className="hotkey-desc">end test</span>
          </span>
          <span className="hotkey">
            <kbd>1</kbd>-<kbd>4</kbd>
            <span className="hotkey-desc">time selection</span>
          </span>
        </div>
      </div>
    </footer>
  )
}
