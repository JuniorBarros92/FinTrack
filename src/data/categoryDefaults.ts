import type { Category, TransactionType } from '../types/finance';

const defaults: Record<TransactionType, Array<Pick<Category, 'name' | 'color' | 'icon'>>> = {
  despesa: [
    { name: 'Mercado', color: '#10B981', icon: 'shopping_cart' },
    { name: 'Gasolina', color: '#F59E0B', icon: 'directions_car' },
    { name: 'Alimentação', color: '#FB923C', icon: 'restaurant' },
    { name: 'Delivery', color: '#F97316', icon: 'restaurant' },
    { name: 'Transporte', color: '#EAB308', icon: 'directions_car' },
    { name: 'Moradia', color: '#10B981', icon: 'home' },
    { name: 'Água e luz', color: '#06B6D4', icon: 'bolt' },
    { name: 'Internet e telefone', color: '#4D8EFF', icon: 'smartphone' },
    { name: 'Saúde', color: '#EC4899', icon: 'health_and_safety' },
    { name: 'Farmácia', color: '#F472B6', icon: 'health_and_safety' },
    { name: 'Lazer', color: '#8B5CF6', icon: 'local_activity' },
    { name: 'Academia', color: '#8B5CF6', icon: 'fitness' },
    { name: 'Educação', color: '#4D8EFF', icon: 'school' },
    { name: 'Roupas e acessórios', color: '#A5ABBF', icon: 'shopping_cart' },
    { name: 'Outros', color: '#A5ABBF', icon: 'receipt' },
  ],
  receita: [
    { name: 'Salário', color: '#10B981', icon: 'payments' },
    { name: 'Ganho diário', color: '#06B6D4', icon: 'trending_up' },
    { name: 'Freelance', color: '#8B5CF6', icon: 'work' },
    { name: 'Comissão', color: '#FB923C', icon: 'payments' },
    { name: 'Renda extra', color: '#4D8EFF', icon: 'work' },
    { name: 'Rendimentos', color: '#F59E0B', icon: 'trending_up' },
    { name: 'Outros', color: '#A5ABBF', icon: 'receipt' },
  ],
};

export function getCategoryOptions(type: TransactionType, categories: Category[]) {
  const saved = categories.filter((category) => category.type === type);
  const normalize = (name: string) => name.trim().toLocaleLowerCase('pt-BR');
  const names = new Set(saved.map((category) => normalize(category.name)));
  return [
    ...defaults[type].filter((category) => !names.has(normalize(category.name)))
      .map((category) => ({ ...category, type })),
    ...saved.map((category) => ({ name: category.name, color: category.color, icon: category.icon, type })),
  ];
}
