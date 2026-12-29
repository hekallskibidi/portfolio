'use client';
import { useRef, useState } from 'react';
import { useLayers } from './Layers';
import type { Box } from './Name';
import { Silk } from './Silk';

/** The green satin of the hero, hung behind a whole section. It stays in place while the text passes over it, and waves under the mouse. */
export function Satin() {
  const { css, js } = useLayers();
  const [ok, setOk] = useState(true);
  const eye = useRef<Box>({ x: 0, y: 0, w: 0, h: 0 }), zoom = useRef(0); // no letter to look through
  return css && js && ok ? <div className="drape" aria-hidden="true"><Silk eye={eye} zoom={zoom} onFail={() => setOk(false)} /></div> : null;
}
