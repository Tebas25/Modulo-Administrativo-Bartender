export interface DrinkItemDto {
  nombre_item: string;
  precio_item: string;
  estado: boolean;
  codigo_modbus: number;
}

export interface DrinkItem {
  nombre_item: string;
  precio_item: number;
  estado: boolean;
  codigo_modbus: number;
}

export interface DrinksDto {
  items: DrinkItemDto[];
}

export interface Drinks {
  items: DrinkItem[];
}

export interface UpdateItemStateDto {
  item_state: boolean;
  item_name: string;
  id_cobot: string;
}

export interface UpdateItemPriceDto {
  item_price: number;
  item_name: string;
  id_cobot: string;
}

export interface SentCreateNewDrinkDto {
  nombre_item: string;
  ingredientes: string;
  imagen: string;
  codigo_modbus: number;
}

export interface CreateNewDrinkDto {
  itemName: string;
  ingredients: string;
  image: string;
  modbusCode: number;
}

// src/types/drinks.ts
export interface GetItemDto {
  id_item: number;
  nombre_item: string;
}

export interface GetItemDetailDto extends GetItemDto {
  ingredientes: string;
  codigo_modbus: number;
}

export interface GetDrinkCatalogDto {
  items: GetItemDetailDto[];
  total: number;
}
