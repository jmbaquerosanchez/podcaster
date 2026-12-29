import { data, type HeadersArgs } from 'react-router';
import { NotFoundView } from '../ui/views/NotFoundView/NotFoundView';
import { cachePolicy } from './cachePolicy';

export function loader() {
  return data(null, { status: 404, headers: cachePolicy.brief });
}

export function headers({ loaderHeaders }: HeadersArgs) {
  return loaderHeaders;
}

/** The view needs no data, so it is the same when the answer of the server does not arrive. */
export const ErrorBoundary = NotFoundView;

export default NotFoundView;
