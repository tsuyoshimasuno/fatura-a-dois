import Card from "fatura-a-dois/Card";
import CardHeader from "fatura-a-dois/CardHeader";
import CardTitle from "fatura-a-dois/CardTitle";
import CardDescription from "fatura-a-dois/CardDescription";
import CardAction from "fatura-a-dois/CardAction";
import CardContent from "fatura-a-dois/CardContent";
import CardFooter from "fatura-a-dois/CardFooter";
import Button from "fatura-a-dois/Button";

export function Default() {
  return (
    <Card style={{ width: 320 }}>
      <CardHeader>
        <CardTitle>Total combinado</CardTitle>
        <CardDescription>Agosto de 2026</CardDescription>
        <CardAction>
          <Button size="sm" variant="outline">
            Detalhes
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>
          R$ 4.230,00
        </p>
      </CardContent>
      <CardFooter>
        <Button size="sm">Ver lançamentos</Button>
      </CardFooter>
    </Card>
  );
}
