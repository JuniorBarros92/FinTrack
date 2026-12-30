import { supabase } from './supabase';

export interface BankConnection {
  item_id: string;
  institution: string;
  synced_at: string | null;
  source?: 'pluggy' | 'passport';
}

type WidgetOptions = {
  connectToken: string;
  updateItem?: string;
  onSuccess: (data: { item: { id: string } }) => void;
  onError: () => void;
  onClose: () => void;
};
type Widget = { init: () => void; close: () => void };
type PluggyWindow = Window & { PluggyConnect?: new (options: WidgetOptions) => Widget };
let loading: Promise<void> | undefined;

async function loadWidget(): Promise<void> {
  if ((window as PluggyWindow).PluggyConnect) return;
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.pluggy.ai/pluggy-connect/v2.7.0/pluggy-connect.js';
      script.onload = () => resolve();
      script.onerror = () => { script.remove(); reject(new Error('Não foi possível abrir a conexão da Pluggy.')); };
      document.head.appendChild(script);
    }).catch((error) => { loading = undefined; throw error; });
  }
  await loading;
  if (!(window as PluggyWindow).PluggyConnect) throw new Error('O componente da Pluggy não carregou.');
}

export async function pluggyRequest<T>(action: string, itemId?: string): Promise<T> {
  if (!supabase) throw new Error('Configure o Supabase e entre na sua conta para conectar um banco.');
  const { data, error } = await supabase.functions.invoke('pluggy-cards', { body: { action, itemId } });
  if (error) {
    let message = 'Não foi possível acessar a integração. Confira a configuração da função Pluggy no Supabase.';
    try {
      const detail = await error.context?.json();
      if (detail?.error) message = detail.error;
    } catch { /* The function may be unavailable. */ }
    throw new Error(message);
  }
  return data as T;
}

export async function openPluggyWidget(
  onConnected: (itemId: string) => void,
  onError: (message: string) => void,
  itemId?: string,
) {
  const { accessToken } = await pluggyRequest<{ accessToken: string }>('token', itemId);
  await loadWidget();
  const Constructor = (window as PluggyWindow).PluggyConnect;
  if (!Constructor) throw new Error('O componente da Pluggy não carregou.');
  const widget = new Constructor({
    connectToken: accessToken,
    ...(itemId ? { updateItem: itemId } : {}),
    onSuccess: ({ item }) => { onConnected(item.id); },
    onError: () => onError('A conexão não foi concluída. Tente novamente.'),
    onClose: () => {},
  });
  widget.init();
}

export async function syncPluggyItem(itemId: string, refresh = false) {
  if (refresh) {
    const result = await pluggyRequest<{ status: string }>('refresh', itemId);
    if (result.status !== 'UPDATED' && result.status !== 'UPDATING' && result.status !== 'PENDING') {
      throw new Error('O banco solicitou uma nova autorização. Reconecte a instituição.');
    }
  }
  for (let attempt = 0; attempt < 30; attempt++) {
    const result = await pluggyRequest<{ status: string; cards?: number; transactions?: number; warning?: string }>('sync', itemId);
    if (result.status === 'UPDATED') return result;
    await new Promise((resolve) => window.setTimeout(resolve, 2000));
  }
  throw new Error('O banco ainda está processando a conexão. Tente sincronizar novamente em alguns minutos.');
}
