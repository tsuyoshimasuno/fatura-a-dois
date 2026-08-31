import { CalendarClock, CreditCard, Home, Plus, Receipt, Tag } from "lucide-react";
import Sidebar from "fatura-a-dois/Sidebar";
import SidebarProvider from "fatura-a-dois/SidebarProvider";
import SidebarHeader from "fatura-a-dois/SidebarHeader";
import SidebarContent from "fatura-a-dois/SidebarContent";
import SidebarFooter from "fatura-a-dois/SidebarFooter";
import SidebarGroup from "fatura-a-dois/SidebarGroup";
import SidebarGroupLabel from "fatura-a-dois/SidebarGroupLabel";
import SidebarGroupAction from "fatura-a-dois/SidebarGroupAction";
import SidebarGroupContent from "fatura-a-dois/SidebarGroupContent";
import SidebarMenu from "fatura-a-dois/SidebarMenu";
import SidebarMenuItem from "fatura-a-dois/SidebarMenuItem";
import SidebarMenuButton from "fatura-a-dois/SidebarMenuButton";
import SidebarMenuAction from "fatura-a-dois/SidebarMenuAction";
import SidebarMenuBadge from "fatura-a-dois/SidebarMenuBadge";
import SidebarMenuSub from "fatura-a-dois/SidebarMenuSub";
import SidebarMenuSubItem from "fatura-a-dois/SidebarMenuSubItem";
import SidebarMenuSubButton from "fatura-a-dois/SidebarMenuSubButton";
import SidebarInput from "fatura-a-dois/SidebarInput";
import SidebarInset from "fatura-a-dois/SidebarInset";
import SidebarSeparator from "fatura-a-dois/SidebarSeparator";

export function Default() {
  return (
    <SidebarProvider style={{ minHeight: 0 }}>
      <div
        style={{
          display: "flex",
          width: 560,
          height: 440,
          border: "1px solid #e2e5ea",
        }}
      >
        <Sidebar style={{ width: 240 }}>
          <SidebarHeader
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px 16px 8px",
            }}
          >
            <span style={{ fontWeight: 700 }}>Fatura a Dois</span>
            <Plus size={16} aria-hidden="true" />
          </SidebarHeader>
          <SidebarContent style={{ paddingLeft: 8, paddingRight: 8 }}>
            <SidebarInput placeholder="Buscar..." />
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Navegação</SidebarGroupLabel>
              <SidebarGroupAction aria-label="Adicionar">
                <Plus size={14} aria-hidden="true" />
              </SidebarGroupAction>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton isActive>
                      <Home size={16} aria-hidden="true" />
                      <span>Início</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton>
                      <Receipt size={16} aria-hidden="true" />
                      <span>Lançamentos</span>
                    </SidebarMenuButton>
                    <SidebarMenuBadge>3</SidebarMenuBadge>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton>
                      <CreditCard size={16} aria-hidden="true" />
                      <span>Cartões</span>
                    </SidebarMenuButton>
                    <SidebarMenuAction aria-label="Editar">
                      <Plus size={14} aria-hidden="true" />
                    </SidebarMenuAction>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton>
                      <Tag size={16} aria-hidden="true" />
                      <span>Categorias</span>
                    </SidebarMenuButton>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton href="#">
                          Fixas
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton href="#" isActive>
                          Variáveis
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton>
                      <CalendarClock size={16} aria-hidden="true" />
                      <span>Parcelas</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter style={{ padding: "8px 16px 16px" }}>
            <span style={{ fontSize: 13, color: "#5b6472" }}>
              Tsuyoshi &amp; Milena
            </span>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset style={{ padding: 16 }}>
          <p style={{ margin: 0, fontSize: 14, color: "#5b6472" }}>
            Conteúdo da página
          </p>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
