'use client'
import { useEffect, useRef, type JSX } from "react";

export default function AdsterraBanner({addId}: {addId: string}): JSX.Element {
    const banner = useRef<HTMLDivElement>(null)

    const atOptions = {
        key: addId,
        format: 'iframe',
        height: 50,
        width: 320,
        params: {},
    }
    useEffect(() => {
    if (banner.current && !banner.current.firstChild) {
        const conf = document.createElement('script')
        const script = document.createElement('script')
        script.type = 'text/javascript'
        script.src = `https://www.highperformanceformat.com/${atOptions.key}/invoke.js`
        conf.innerHTML = `atOptions = ${JSON.stringify(atOptions)}`

        banner.current.append(conf)
        banner.current.append(script)
    }
}, [banner])

    return (
        <div className="flex flex-col items-center gap-2 my-8">
            <span className="text-[0.65rem] tracking-[0.2em] uppercase text-muted">Advertisement</span>
            <div
                id="container-94c2add6df163002cd78c7966d02b348"
                className="flex justify-center items-center text-white text-center rounded-lg border border-border bg-surface p-2"
                ref={banner}
            ></div>
        </div>
    )
}