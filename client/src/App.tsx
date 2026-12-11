import { Content, Header, HeaderName, SkipToContent, Theme } from '@carbon/react';
import { SearchPage } from './features/page/SearchPage';
import { messages } from './messages';

export function App() {
  return (
    <Theme theme="white">
      <Header aria-label={messages.appName}>
        <SkipToContent href="#main-content" />
        <HeaderName href="/" prefix="">
          {messages.appName}
        </HeaderName>
      </Header>
      <Content id="main-content">
        <SearchPage />
      </Content>
    </Theme>
  );
}
