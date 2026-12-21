// GENERATED from src/components/sections/FAQ.astro by tools/astro-to-next.mjs. Edit the Astro file, then regenerate.
import { site } from '@/lib/site';
import ScrollWords from '@/components/ScrollWords';
import Icon from '@/components/Icon';

export default function FAQ() {
  return (
    <>
      <section className="faq container">
        <div className="faq-card">
          <div className="faq-left">
            <ScrollWords as="h2" className="h2" text="常见问题" />
          </div>
          <div className="faq-rows" data-faq="">
            {site.faq.map((it, i) => (
              <>
                {i > 0 && <div className="divider"></div>}
                <button type="button" className="faq-item" data-faq-item="" aria-expanded={i === 0 ? 'true' : 'false'}>
                  <div className="faq-head">
                    <h4 className="h4 balance">{it.q}</h4>
                    <span className="faq-toggle"><Icon name="plus" size={16} /></span>
                  </div>
                  <div className="faq-answer" data-faq-answer="">
                    <p className="body-l muted">{it.a}</p>
                  </div>
                </button>
              </>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
