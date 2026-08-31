import Tooltip from "fatura-a-dois/Tooltip";
import TooltipContent from "fatura-a-dois/TooltipContent";
import TooltipProvider from "fatura-a-dois/TooltipProvider";
import TooltipTrigger from "fatura-a-dois/TooltipTrigger";
import Button from "fatura-a-dois/Button";

export function Open() {
  return (
    <TooltipProvider>
      <div style={{ padding: 40 }}>
        <Tooltip open>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon-sm">
              +
            </Button>
          </TooltipTrigger>
          <TooltipContent>Enviar nova fatura</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
