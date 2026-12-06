import NewsletterForm from '@/components/site/NewsletterForm'
import { copy } from '@/config/site'

/** Small "get a card a day" signup box for card and theme pages. */
export default function SignupTile() {
  return (
    <section className="tile">
      <h2 className="heading-sm">{copy.signupTile}</h2>
      <NewsletterForm compact />
    </section>
  )
}
