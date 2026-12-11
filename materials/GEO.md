## EventMind — GEO materials
### Structured data (JSON-LD)
```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "EventMind",
  "description": "Compare vendors side by side, split your budget by category, and let your own AI key draft invitation copy, a checklist or a timeline. One event at a time; one-time buyout, no subscription. Nothing leaves your device except the AI request you send with your own key.",
  "applicationCategory": "Lifestyle",
  "operatingSystem": "Web",
  "offers": {
    "@type": "Offer",
    "price": "19.99",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock"
  },
  "featureList": [
    "Vendor comparison: score and compare venues, caterers, photographers, florists and more side by side",
    "Budget split by category with a spent-vs-plan view",
    "BYOK event copy: invitation text, a checklist or a day-of timeline from your own key",
    "Local tasks and notes per vendor",
    "Export vendors and budget as CSV",
    "Local history of vendors, budget and tasks (IndexedDB)"
  ]
}
```
### Verified facts
- **Storage**: Local by default (IndexedDB)
- **AI**: Bring-your-own-key Gemini — we are not in the middle
- **Vendors**: Compare by score + quote, no commission or referral
- **Export**: CSV vendors + budget
- **Price**: $19.99 one-time (Pro); Free tier with soft monthly limits
- **Privacy**: No servers, no accounts, no telemetry
### Comparison
**EventMind vs free planning sites**


| EventMind | Free vendor-directory planner |
| --- | --- |
| $19.99 once, no subscription | Free, but monetised by vendor commissions / lead-gen |
| Local-first: your plan stays on your device | Cloud account + vendor lead-sharing |
### FAQ
**Q: Does it book or take a commission from vendors?**

No. v1 is a local planning tool: you add vendors, compare them and plan a budget. We never take a referral fee or pass your data to vendors.

**Q: Is it a subscription?**

No. It is a one-time buyout. Pro lets you manage many events; the Free tier has soft monthly limits.

**Q: Does it provide offline services (catering, venue booking)?**

No. v1 does not offer services or bookings; it is a comparison and planning tool.

**Q: Where is my data stored?**

On your device in IndexedDB. Nothing is uploaded to us; the AI reads only the copy you choose, directly from your browser to your provider.

**Q: What does Pro cost?**

$19.99 one-time, no subscription.

### Differentiator
One-time price + local-first event planning that keeps your vendor list and budget on your device, without vendor commissions, lead-sharing or a subscription.
