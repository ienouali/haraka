import {useCallback, useEffect, useState} from 'react';
import type {Undo} from '../data/db';
import {useDesk} from '../i18n.agenda';

export type Say = (text: string, undo?: Undo) => void;
interface Message {text: string; undo?: Undo; id: number}

export function useToast() {
    const [message, setMessage] = useState<Message | null>(null);
    const say: Say = useCallback((text, undo) => setMessage({text, undo, id: Date.now()}), []);
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), message.undo ? 8000 : 4000);
        return () => clearTimeout(timer);
    }, [message]);
    return {say, message};
}

export const ToastArea = ({children}: {children: React.ReactNode}) => <div role="status" className="pointer-events-none fixed inset-x-3 bottom-4 z-40 grid justify-items-center">{children}</div>;
export function Toast({message, say}: {message: Message | null; say: Say}) {
    const {d} = useDesk();
    if (!message) return null;
    return (
        <div key={message.id} className="toast pointer-events-auto flex min-h-14 max-w-full items-center gap-4 rounded-3xl bg-ink py-2 pe-2 ps-5 text-card shadow-xl">
            <p className="pe-3 leading-snug">{message.text}</p>
            {message.undo && <button type="button" className="button button-line" onClick={async () => say((await message.undo!()) ? d.undone : d.cantUndo)}>{d.undo}</button>}
        </div>
    );
}
