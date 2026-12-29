import dynamic from 'next/dynamic';

export const mdxComponents = {
  EventLoopStepper: dynamic(() =>
    import('./widgets/EventLoopStepper').then((m) => m.EventLoopStepper),
  ),
  RequestPath: dynamic(() =>
    import('./widgets/RequestPath').then((m) => m.RequestPath),
  ),
  UrlJourney: dynamic(() =>
    import('./widgets/UrlJourney').then((m) => m.UrlJourney),
  ),
};

export type MDXComponents = typeof mdxComponents;
