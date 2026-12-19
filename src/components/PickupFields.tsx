"use client";
import { useState } from "react";

type Opt = { value: "SHIPPING" | "STORE_PICKUP" | "COURIER_PICKUP"; title: string; text: string };

/** Escolha de como o lojista recebe o pedido: envio, retirada própria ou retirada por terceiro. */
export function PickupFields({ address, store }: { address: string; store: string }) {
  const [m, setM] = useState<Opt["value"]>("SHIPPING");
  const opts: Opt[] = [
    { value: "SHIPPING", title: "Receber no meu endereço", text: address },
    { value: "STORE_PICKUP", title: "Retirar na loja", text: store },
    { value: "COURIER_PICKUP", title: "Enviar alguém buscar", text: "Táxi, mototáxi ou alguém da sua equipe. Entregamos o pedido a quem você indicar." },
  ];
  return (
    <div className="choice-list" role="radiogroup" aria-label="Como você quer receber">
      {opts.map((o) => (
        <label key={o.value} className={`choice${m === o.value ? " on" : ""}`}>
          <input type="radio" name="pickupMethod" value={o.value} checked={m === o.value} onChange={() => setM(o.value)} />
          <span className="choice-dot" aria-hidden />
          <span className="choice-body">
            <b>{o.title}</b>
            <span>{o.text}</span>
            {o.value === "SHIPPING" && m === "SHIPPING" && <em>Frete e prazo combinados no WhatsApp. Para outro endereço, escreva nas observações.</em>}
            {o.value === "COURIER_PICKUP" && m === "COURIER_PICKUP" && (
              <span className="field fade-up" style={{ marginTop: 10 }}>
                <span className="sr-only">Nome de quem vai buscar</span>
                <input className="input" name="pickupPerson" maxLength={120} required placeholder="Nome de quem vai buscar (ex.: João, táxi placa ABC-1234)" />
              </span>
            )}
          </span>
        </label>
      ))}
    </div>
  );
}
