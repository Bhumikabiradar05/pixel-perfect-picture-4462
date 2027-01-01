export const SAMPLE_REQUEST = `Hi! I run Petal & Stem, a small flower shop, and we need a proper website. Right now all our orders come through Instagram messages and it's getting out of hand.

Customers should be able to browse bouquets by occasion and order online with card payment. We also need same-day delivery, but only if they order before 1pm. I'd love some kind of loyalty thing for regulars, not sure what exactly yet.

My sister can take the product photos. The site has to work really well on phones because that's where almost everyone finds us. We want to get an email every time an order comes in.

Our budget is around $4,500. It would be great to have it live before Mother's Day, which is our busiest week. Can you also hand over a short guide so I can update the bouquets myself?

Thanks,
Nadia`;

/** A short worked example for the public page. */
export const EXAMPLE_REQUEST = `We need a booking page for our yoga studio. Members should be able to reserve a class and cancel up to 2 hours before. Maybe some kind of waitlist? It has to work well on phones. We'd like it live by the end of March.`;

export const EXAMPLE_REQUIREMENTS = [
  {
    id: "reserve",
    title: "Class reservations",
    status: "confirmed",
    quote: "Members should be able to reserve a class",
  },
  {
    id: "cancel",
    title: "Cancellation window",
    status: "confirmed",
    quote: "cancel up to 2 hours before",
  },
  {
    id: "waitlist",
    title: "Waitlist for full classes",
    status: "unclear",
    quote: "Maybe some kind of waitlist?",
  },
  { id: "budget", title: "Budget", status: "missing", quote: null },
] as const;
