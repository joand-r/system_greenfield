import React from 'react';
import { VscWarning } from 'react-icons/vsc';
import { Boton } from './Boton';

interface Props {
  children: React.ReactNode;
  reiniciarCon?: string;
}

interface Estado {
  error: Error | null;
}

const ES_VERSION_NUEVA =
  /dynamically imported module|Importing a module script failed|Loading chunk|Unable to preload/i;

export class LimiteDeErrores extends React.Component<Props, Estado> {
  state: Estado = { error: null };

  static getDerivedStateFromError(error: Error): Estado {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Error de pantalla:', error, info.componentStack);
  }

  componentDidUpdate(previas: Props) {
    if (this.state.error && previas.reiniciarCon !== this.props.reiniciarCon) {
      this.setState({ error: null });
    }
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const versionNueva = ES_VERSION_NUEVA.test(error.message);

    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4" role="alert">
        <div className="tarjeta flex w-full max-w-md flex-col items-center gap-3 p-8 text-center">
          <VscWarning className="h-10 w-10 text-amber-500" aria-hidden="true" />
          <p className="text-base font-bold text-body-color dark:text-body-color-dark">
            {versionNueva ? 'Hay una versión nueva' : 'Algo salió mal en esta pantalla'}
          </p>
          <p className="text-xs text-body-color dark:text-body-color-dark">
            {versionNueva
              ? 'Actualiza para cargar los últimos cambios.'
              : 'Tus datos están a salvo. Puedes reintentar o volver al inicio.'}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {versionNueva ? (
              <Boton type="button" onClick={() => window.location.reload()}>
                Actualizar
              </Boton>
            ) : (
              <Boton type="button" onClick={() => this.setState({ error: null })}>
                Reintentar
              </Boton>
            )}
            <Boton type="button" variante="secondary" onClick={() => window.location.assign('/')}>
              Ir al inicio
            </Boton>
          </div>
        </div>
      </div>
    );
  }
}
