/// <reference types="vite/client" />
/// <reference types="mdui/jsx.zh-cn.d.ts" />

import type React from 'react';

type MduiIconElementProps = React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
  slot?: string;
};

declare global {
  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        [key: `mdui-icon-${string}`]: MduiIconElementProps;
      }
    }
  }
}
