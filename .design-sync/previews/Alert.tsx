import Alert from "fatura-a-dois/Alert";
import AlertTitle from "fatura-a-dois/AlertTitle";
import AlertDescription from "fatura-a-dois/AlertDescription";

export function Default() {
  return (
    <Alert style={{ maxWidth: 360 }}>
      <AlertTitle>Fatura de agosto enviada</AlertTitle>
      <AlertDescription>
        Os lançamentos já estão disponíveis para revisão.
      </AlertDescription>
    </Alert>
  );
}

export function Destructive() {
  return (
    <Alert variant="destructive" style={{ maxWidth: 360 }}>
      <AlertTitle>Não foi possível importar a fatura</AlertTitle>
      <AlertDescription>
        Verifique o arquivo PDF e tente novamente.
      </AlertDescription>
    </Alert>
  );
}
