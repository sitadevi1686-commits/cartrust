"use client";
import NextLink from "next/link";
import {
  usePathname,
  useRouter,
  useSearchParams as useNextSearchParams,
  useParams,
} from "next/navigation";
export { useParams };
export function Link({ to, ...props }) {
  return <NextLink href={to} {...props} />;
}
export function useNavigate() {
  const router = useRouter();
  return (url, options = {}) =>
    options.replace ? router.replace(url) : router.push(url);
}
export function useSearchParams() {
  const params = useNextSearchParams(),
    router = useRouter(),
    path = usePathname();
  return [
    params,
    (value, options = {}) =>
      router[options.replace ? "replace" : "push"](`${path}?${value}`, {
        scroll: false,
      }),
  ];
}
export function useLocation() {
  return { hash: typeof window === "undefined" ? "" : window.location.hash };
}
