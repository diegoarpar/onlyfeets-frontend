'use client'
import { useEffect, useRef, type JSX } from "react";

export default function AdsterraBanner({addId}: {addId: string}): JSX.Element {
    const banner = useRef<HTMLDivElement>(null)
    const available = useRef<HTMLDivElement>(null)
    const frame = useRef<HTMLDivElement>(null)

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

    // The network can serve a banner wider than the one requested (468x60),
    // so shrink whatever arrives until it fits the screen.
    useEffect(() => {
        const space = available.current
        const box = frame.current
        const ad = banner.current
        if (!space || !box || !ad) return

        const fit = () => {
            const scale = Math.min(1, space.clientWidth / ad.offsetWidth)
            ad.style.transform = `scale(${scale})`
            box.style.width = `${ad.offsetWidth * scale}px`
            box.style.height = `${ad.offsetHeight * scale}px`
        }
        const observer = new ResizeObserver(fit)
        observer.observe(space)
        observer.observe(ad)
        return () => observer.disconnect()
    }, [])

    return (
        <div className="flex flex-col items-center gap-2 my-8 px-4">
            <span className="text-[0.65rem] tracking-[0.2em] uppercase text-muted">Advertisement</span>
            <div ref={available} className="w-full">
                <div ref={frame} className="mx-auto overflow-hidden">
                    <div
                        id="container-94c2add6df163002cd78c7966d02b348"
                        className="flex w-max origin-top-left justify-center items-center text-white text-center rounded-lg border border-border bg-surface p-2"
                        ref={banner}
                    ></div>
                </div>
            </div>
        </div>
    )
}