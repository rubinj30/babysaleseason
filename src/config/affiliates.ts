// Central affiliate configuration. Every outbound retailer link goes through src/lib/links.ts,
// so swapping placeholder tags for real ones is a one-file change.
//
// Amazon Associates is live (owner's tracking ID below). Everything else is still a PLACEHOLDER;
// placeholders are deliberately not real-looking IDs so no commission can route to a stranger.

export const AFFILIATES = {
  amazon: {
    // Owner's Amazon Associates tracking ID (spelled exactly like this, no 'n'). Every Amazon link gets ?tag=<this>.
    tag: 'babysaleseaso-20',
    registryUrl: 'https://www.amazon.com/baby-reg/homepage', // Amazon's baby registry landing page
    searchUrl: 'https://www.amazon.com/s',
  },
  target: {
    // TODO(owner): Target Partners (via Impact). Real links look like https://goto.target.com/c/<pub>/<ad>/2092?u=<encoded url>
    impactPublisherId: 'TODO_TARGET_IMPACT_PUBLISHER_ID',
    searchUrl: 'https://www.target.com/s',
  },
  babylist: {
    // TODO(owner): Babylist affiliate/partner program (later).
    enabled: false,
    registryUrl: 'https://www.babylist.com/',
  },
  albee: {
    // TODO(owner): check whether Albee Baby runs an affiliate program and which network.
    param: null as string | null,
  },
  macrobaby: {
    // TODO(owner): check whether MacroBaby runs an affiliate program and which network.
    param: null as string | null,
  },
  brand: {
    // Brand sites: many (Nanit, Owlet, Ergobaby, Stokke...) run their own programs. Not joined.
    param: null as string | null,
  },
};

export const isPlaceholder = (v: string | null | undefined) => !v || v.startsWith('TODO');
