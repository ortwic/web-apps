import { BehaviorSubject } from 'rxjs';

type NotificationType = 'info' | 'warn' | 'error';
type Message = {
    message: string;
    type: NotificationType;
};

export function createMessageStack() {
    const items = new BehaviorSubject<Message[]>([]);

    return {
        messages$: items.asObservable(),
        push: (...messages: Message[]) => items.next([...messages, ...items.value]),
        pop: (): Message | null => {
            const current = items.value;
            if (current.length > 0) {
                items.next(current.slice(0, -1));
                return current[current.length - 1];
            }
            return null;
        },
        exists: (value: Message) => items.value.some((item) => item.message === value.message)
    };
}

export const messageStack = createMessageStack();

function show(message: Message, timeoutSec = 2) {
    if (!messageStack.exists(message)) {
        messageStack.push(message);

        if (timeoutSec > 0) {
            setTimeout(() => messageStack.pop(), timeoutSec * 1000);
        }
    }
}

export function showInfo(message: string, timeoutSec = 5) {
    show({ message, type: 'info' }, timeoutSec);
}

export function showWarn(message: string, timeoutSec = 5) {
    show({ message, type: 'warn' }, timeoutSec);
}

export function showError(message: string, timeoutSec = 5) {
    console.error(message);
    show({ message, type: 'error' }, timeoutSec);
}
