import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { ArrowLeft, CheckCheck, Send } from "lucide-react";
import { useDemo } from "./DemoContext";
import { Avatar, Button, Card, PageHeader } from "./ui";

export function Messages() {
  const { t, route, clinic, go, typing, format } = useDemo();
  const last = (id: number) => clinic.threads[id]?.[clinic.threads[id].length - 1];
  const order = Object.keys(clinic.threads)
    .map(Number)
    .sort((a, b) => {
      const [x, y] = [last(a)!, last(b)!];
      return y.day - x.day || y.minute - x.minute || y.id - x.id;
    });
  const selected = route.id;

  return (
    <>
      <PageHeader
        className={selected ? "max-lg:hidden" : undefined}
        title={t("Mensajes", "Messages")}
        note={t("WhatsApp del consultorio, simulado: nada sale de esta página.", "The clinic's WhatsApp, simulated: nothing leaves this page.")}
      />
      <div className="grid gap-4 lg:grid-cols-[19rem_1fr] xl:grid-cols-[19rem_1fr_17rem]">
        <Card className={clsx("!p-2 lg:h-[calc(100dvh-14rem)] lg:min-h-[440px] lg:overflow-y-auto", selected && "hidden lg:block")}>
          <ul>
            {order.map((id) => {
              const patient = clinic.patients[id - 1];
              const message = last(id)!;
              const isUnread = clinic.unread.includes(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => go("messages", id)}
                    aria-current={id === selected || undefined}
                    className={clsx(
                      "flex w-full items-center gap-3 rounded-xl p-2.5 text-left",
                      id === selected ? "bg-ui-tint" : "hover:bg-ui-sunken"
                    )}
                  >
                    <Avatar name={patient.name} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between gap-2">
                        <span className="truncate font-medium">{patient.name}</span>
                        <span className="shrink-0 text-xs text-ui-soft">
                          {message.day === 0 ? format.time(message.minute) : t("Ayer", "Yesterday")}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 text-sm text-ui-soft">
                        <span className={clsx("flex-1 truncate", isUnread && "font-medium text-ui-ink")}>
                          {typing.includes(id) ? t("escribiendo…", "typing…") : message.text}
                        </span>
                        {isUnread && (
                          <span className="size-2.5 shrink-0 rounded-full bg-ui-accent" aria-label={t("Sin leer", "Unread")} />
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
        {selected ? (
          <Chat key={selected} patientId={selected} />
        ) : (
          <Card className="hidden h-[calc(100dvh-14rem)] min-h-[440px] items-center justify-center text-ui-soft lg:flex">
            {t("Elige una conversación.", "Pick a conversation.")}
          </Card>
        )}
        <div className={clsx("xl:block", selected ? "hidden" : "lg:col-span-2 xl:col-span-1")}>
          <Automations />
        </div>
      </div>
    </>
  );
}

function Chat({ patientId }: { patientId: number }) {
  const { t, clinic, summaries, typing, send, markRead, go, format, sayDay } = useDemo();
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const patient = clinic.patients[patientId - 1];
  const messages = clinic.threads[patientId] ?? [];
  const { next, balance } = summaries.get(patientId)!;
  const isTyping = typing.includes(patientId);

  useEffect(() => {
    markRead(patientId);
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, isTyping, markRead, patientId]);

  const quick = [
    {
      label: t("Datos de pago", "Payment details"),
      text: t("Claro, te comparto los datos del consultorio. Cuando pagues, envíanos la captura.", "Sure, here are the clinic's payment details. Send us the confirmation once you pay."),
      answer: t("Listo, ya lo hice. Gracias", "Done, just sent it. Thanks"),
    },
    {
      label: t("Indicaciones", "Instructions"),
      text: t("Para esta cita no necesitas ayuno. Trae tus exámenes anteriores, por favor.", "No need to fast for this visit. Please bring any previous test results."),
      answer: t("Entendido, muchas gracias 🙏", "Got it, thank you 🙏"),
    },
    {
      label: t("Ubicación", "Location"),
      text: t("Estamos en el segundo piso, consultorio 4. Hay estacionamiento al lado.", "We are on the second floor, office 4. There is parking next door."),
      answer: t("Perfecto, nos vemos", "Perfect, see you"),
    },
  ];

  return (
    <Card className="flex h-[calc(100dvh-13.5rem)] min-h-[440px] flex-col overflow-hidden !p-0 lg:h-[calc(100dvh-14rem)]">
      <div className="flex items-center gap-3 border-b border-ui-line px-3 py-2.5 sm:px-4">
        <Button kind="ghost" className="-ml-1 px-2 lg:hidden" onClick={() => go("messages")} label={t("Volver", "Back")}>
          <ArrowLeft size={18} />
        </Button>
        <Avatar name={patient.name} />
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => go("patients", patientId)} className="block max-w-full truncate font-medium hover:underline">
            {patient.name}
          </button>
          <p className="truncate text-sm text-ui-soft">
            {balance > 0
              ? `${t("Debe", "Owes")} ${format.money(balance)}`
              : next
                ? `${t("Cita", "Visit")} ${sayDay(next.day)}, ${format.time(next.start)}`
                : t("Sin citas próximas", "No upcoming visits")}
          </p>
        </div>
      </div>
      <div ref={scroller} role="log" className="demo-chat flex-1 space-y-2 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="pt-10 text-center text-sm text-ui-soft">{t("Escribe el primer mensaje.", "Write the first message.")}</p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={clsx(
              "demo-rise w-fit max-w-[85%] rounded-2xl px-3 py-2 text-[15px] shadow-sm sm:max-w-[70%]",
              message.from === "clinic" ? "demo-bubble-out ml-auto rounded-tr-sm" : "rounded-tl-sm bg-ui-card"
            )}
          >
            {message.text}
            <span className="ml-3 mt-1 inline-flex translate-y-0.5 items-center gap-1 text-[11px] opacity-70">
              {format.time(message.minute)}
              {message.from === "clinic" && <CheckCheck size={13} aria-hidden="true" />}
            </span>
          </div>
        ))}
        {isTyping && (
          <div className="flex w-fit gap-1 rounded-2xl rounded-tl-sm bg-ui-card px-4 py-3" aria-label={t("Escribiendo", "Typing")}>
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="demo-blink size-2 rounded-full bg-ui-soft" style={{ animationDelay: `${dot * 180}ms` }} />
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-ui-line p-3">
        <div className="mb-2 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {quick.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={isTyping}
              onClick={() => send(patientId, item.text, item.answer)}
              className="min-h-8 shrink-0 rounded-full border border-ui-line px-3 text-sm hover:bg-ui-tint disabled:opacity-40"
            >
              {item.label}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!text.trim()) return;
            send(patientId, text.trim(), isTyping ? undefined : t("¡Gracias por responder!", "Thanks for getting back to me!"));
            setText("");
          }}
        >
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t("Escribe un mensaje", "Write a message")}
            aria-label={t("Escribe un mensaje", "Write a message")}
            className="min-h-11 min-w-0 flex-1 rounded-full bg-ui-sunken px-4 text-base sm:text-sm"
          />
          <Button type="submit" kind="main" className="size-11 shrink-0 !rounded-full !p-0" label={t("Enviar", "Send")}>
            <Send size={17} />
          </Button>
        </form>
      </div>
    </Card>
  );
}

function Automations() {
  const { t } = useDemo();
  const [on, setOn] = useState([true, true, false, true]);
  const rules = [
    [t("Recordatorio el día antes", "Reminder the day before"), t("Pide confirmar con un toque", "Asks to confirm in one tap")],
    [t("Aviso 2 horas antes", "Notice 2 hours before"), t("Solo a quienes confirmaron", "Only to confirmed patients")],
    [t("Encuesta después de la visita", "Survey after the visit"), t("Una pregunta, del 1 al 5", "One question, from 1 to 5")],
    [t("Saldo pendiente", "Balance due"), t("Cada 7 días, máximo 3 veces", "Every 7 days, 3 times at most")],
  ];
  return (
    <Card title={t("Mensajes automáticos", "Automatic messages")}>
      <ul className="space-y-4">
        {rules.map(([title, note], index) => (
          <li key={title}>
            <label className="flex cursor-pointer items-start justify-between gap-4 text-sm">
              <span>
                <span className="block font-medium">{title}</span>
                <span className="text-ui-soft">{note}</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={on[index]}
                onChange={() => setOn(on.map((value, i) => (i === index ? !value : value)))}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full bg-ui-line transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-ui-accent peer-checked:after:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
              />
            </label>
          </li>
        ))}
      </ul>
    </Card>
  );
}
