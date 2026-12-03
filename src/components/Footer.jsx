import { motion, useSpring } from 'framer-motion'
import { Github, Twitter, Mail } from 'lucide-react'
import { useCallback, useRef } from 'react'

const links = [
  { icon: Github, label: 'GitHub', href: 'https://github.com/Mysz0' },
  { icon: Twitter, label: 'Twitter', href: 'https://x.com/Myszo0' },
  { icon: Mail, label: 'Email', href: 'mailto:dev@hyruki.cc' },
]

function SocialLink({ icon: Icon, label, href }) {
  const ref = useRef(null)
  const y = useSpring(0, { stiffness: 300, damping: 20, mass: 0.4 })
  const scale = useSpring(1, { stiffness: 400, damping: 15 })

  const handleHover = useCallback(() => {
    y.set(-4)
    scale.set(1.15)
  }, [y, scale])

  const handleLeave = useCallback(() => {
    y.set(0)
    scale.set(1)
  }, [y, scale])

  return (
    <motion.a
      ref={ref}
      href={href}
      target={href.startsWith('mailto') ? undefined : '_blank'}
      rel={href.startsWith('mailto') ? undefined : 'noopener noreferrer'}
      aria-label={label}
      className="group relative transition-colors duration-300"
      style={{ color: 'var(--text-muted)', y, scale }}
      onMouseEnter={handleHover}
      onMouseLeave={handleLeave}
    >
      <Icon size={20} className="group-hover:text-[var(--accent)] transition-colors duration-300" />
      <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
        {label}
      </span>
    </motion.a>
  )
}

export default function Footer() {
  return (
    <motion.footer
      className="py-16 text-center max-w-5xl mx-auto px-6 sm:px-8 border-t border-[var(--border)]"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.8 }}
    >
      <div className="flex items-center justify-center gap-10 mb-10">
        {links.map(({ icon, label, href }) => (
          <SocialLink key={label} icon={icon} label={label} href={href} />
        ))}
      </div>
      <p className="text-xs text-[var(--text-muted)]">
        &copy; {new Date().getFullYear()} Hyruki
      </p>
    </motion.footer>
  )
}
