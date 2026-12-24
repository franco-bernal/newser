import { useEffect, useRef } from "react";
import "./newser.css";

/** Solo pone el lugar: todo el programa vive en newser.ts, que no depende de React. */
export function Newser() {
	const zona = useRef<HTMLDivElement>(null);
	useEffect(() => {
		let quita = () => {};
		let vivo = true;
		import("./newser").then(({ iniciar }) => {
			if (vivo && zona.current) quita = iniciar(zona.current, { salir: () => window.location.assign("/dashboard") });
		});
		return () => {
			vivo = false;
			quita();
		};
	}, []);
	return <div ref={zona} className="nw" />;
}
