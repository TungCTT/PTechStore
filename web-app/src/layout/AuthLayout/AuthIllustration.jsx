export default function AuthIllustration() {
  return (
    <div className="auth-illustration" aria-hidden="true">
      <svg viewBox="0 0 440 280" className="auth-illustration__svg">
        <defs>
          <linearGradient id="ill-screen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3b5bfd" />
            <stop offset="1" stopColor="#7c3aed" />
          </linearGradient>
          <linearGradient id="ill-phone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#22d3ee" />
            <stop offset="1" stopColor="#3b5bfd" />
          </linearGradient>
        </defs>

        <ellipse cx="220" cy="262" rx="190" ry="12" fill="rgba(0,0,0,0.25)" />

        <rect x="40" y="30" width="270" height="170" rx="14" fill="#101a45" stroke="rgba(255,255,255,0.2)" />
        <rect x="52" y="42" width="246" height="146" rx="8" fill="url(#ill-screen)" />
        <rect x="68" y="58" width="90" height="10" rx="5" fill="rgba(255,255,255,0.85)" />
        <rect x="68" y="76" width="140" height="7" rx="3.5" fill="rgba(255,255,255,0.45)" />
        <rect x="68" y="104" width="64" height="64" rx="10" fill="rgba(255,255,255,0.18)" />
        <rect x="142" y="104" width="64" height="64" rx="10" fill="rgba(255,255,255,0.18)" />
        <rect x="216" y="104" width="64" height="64" rx="10" fill="rgba(255,255,255,0.18)" />
        <circle cx="100" cy="128" r="11" fill="rgba(255,255,255,0.7)" />
        <circle cx="174" cy="128" r="11" fill="rgba(255,255,255,0.7)" />
        <circle cx="248" cy="128" r="11" fill="rgba(255,255,255,0.7)" />
        <rect x="76" y="148" width="48" height="6" rx="3" fill="rgba(255,255,255,0.6)" />
        <rect x="150" y="148" width="48" height="6" rx="3" fill="rgba(255,255,255,0.6)" />
        <rect x="224" y="148" width="48" height="6" rx="3" fill="rgba(255,255,255,0.6)" />
        <rect x="14" y="198" width="322" height="14" rx="7" fill="#1b2a66" />
        <rect x="140" y="198" width="70" height="5" rx="2.5" fill="#2d3f8f" />

        <rect x="290" y="78" width="112" height="186" rx="20" fill="#0d1537" stroke="rgba(255,255,255,0.28)" />
        <rect x="299" y="88" width="94" height="166" rx="13" fill="url(#ill-phone)" />
        <rect x="324" y="93" width="44" height="7" rx="3.5" fill="#0d1537" />
        <circle cx="346" cy="150" r="26" fill="rgba(255,255,255,0.22)" />
        <circle cx="346" cy="150" r="14" fill="rgba(255,255,255,0.7)" />
        <rect x="312" y="196" width="68" height="8" rx="4" fill="rgba(255,255,255,0.75)" />
        <rect x="320" y="212" width="52" height="6" rx="3" fill="rgba(255,255,255,0.45)" />
        <rect x="312" y="228" width="68" height="14" rx="7" fill="rgba(255,255,255,0.9)" />
      </svg>

      <span className="auth-illustration__chip auth-illustration__chip--sale">-20%</span>
      <span className="auth-illustration__chip auth-illustration__chip--verified">
        Chính hãng 100%
      </span>
    </div>
  );
}
