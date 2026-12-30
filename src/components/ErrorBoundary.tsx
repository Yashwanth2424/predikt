import { Component, type ReactNode } from 'react';
import { Heading, Screen } from './Layout';

function goHome() {
  window.location.hash = '';
  window.location.reload();
}

export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  private tryAgain = () => this.setState({ hasFailed: false });

  componentDidMount() {
    window.addEventListener('hashchange', this.tryAgain);
  }

  componentWillUnmount() {
    window.removeEventListener('hashchange', this.tryAgain);
  }

  render() {
    if (!this.state.hasFailed) return this.props.children;
    return (
      <div className="app">
        <Screen next={{ label: 'Home', onClick: goHome }}>
          <Heading title="Something went wrong">
            This page could not be shown. Please go back to the home screen.
          </Heading>
        </Screen>
      </div>
    );
  }
}
