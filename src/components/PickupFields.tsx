"use client";
import { useState } from "react";

export function PickupFields() {
  const [m, setM] = useState("STORE_PICKUP");
  return (
    <div className="stack" style={{ ["--gap" as string]: "10px" }}>
      <label className="check"><input type="radio" name="pickupMethod" value="STORE_PICKUP" checked={m === "STORE_PICKUP"} onChange={() => setM("STORE_PICKUP")} /> <span>Retiro pessoalmente na loja</span></label>
      <label className="check"><input type="radio" name="pickupMethod" value="COURIER_PICKUP" checked={m === "COURIER_PICKUP"} onChange={() => setM("COURIER_PICKUP")} /> <span>Vou enviar alguém buscar (táxi, motoboy ou funcionário)</span></label>
      {m === "COURIER_PICKUP" && (
        <div className="field fade-up"><label htmlFor="pickupPerson">Nome de quem vai buscar</label><input className="input" id="pickupPerson" name="pickupPerson" maxLength={120} required placeholder="Ex.: Taxista João, placa ABC-1234" /></div>
      )}
    </div>
  );
}
