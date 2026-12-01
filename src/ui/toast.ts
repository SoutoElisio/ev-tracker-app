import { ref } from 'vue';

export interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

export const toast = ref<Toast | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;

export function showToast(t: Toast, ms = 4000) {
  toast.value = t;
  clearTimeout(timer);
  timer = setTimeout(clearToast, ms);
}

export function clearToast() {
  toast.value = null;
}
