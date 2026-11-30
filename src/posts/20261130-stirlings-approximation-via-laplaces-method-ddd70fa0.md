---
title: "Stirling's Approximation via Laplace's Method"
subtitle: "Asymptotic analysis of the Gamma integral"
author: "Contributing Author"
date: "2026-11-30"
abstract: "We derive Stirling's asymptotic formula for $n!$ by localizing the Euler Gamma integral around its stationary point and expanding the exponent to quadratic order."
keywords: ["Asymptotics", "Gamma Function", "Laplace Method"]
---

## 1. Integral Representation

For every positive integer $n \ge 1$, Euler's Gamma integral gives

\begin{equation}
n! = \Gamma(n+1) = \int_0^\infty t^n e^{-t}\dd{t}.
\label{eq:gamma}
\end{equation}

Substituting $t = n u$ centers the peak of the integrand at $u = 1$:

\begin{align}
n! &= n^{n+1} \int_0^\infty e^{n(\log u - u)}\dd{u} \nonumber \\
&= n^{n+1} e^{-n} \int_{-1}^\infty \exp\!\Bigl(n\bigl[\log(1+s) - s\bigr]\Bigr)\dd{s}.
\label{eq:shifted}
\end{align}

## 2. Quadratic Expansion and Gaussian Limit

:::theorem Stirling's Formula
As $n \to \infty$, the factorial satisfies
$$
n! \sim \sqrt{2\pi n}\left(\frac{n}{e}\right)^n.
$$
:::

:::proof
Near $s = 0$, Taylor's theorem yields $\log(1 + s) - s = -\frac{s^2}{2} + \O(s^3)$. Rescaling $s = v / \sqrt{n}$ in \eqref{eq:shifted} transforms the integral into
$$
\int_{-\sqrt{n}}^\infty \exp\!\left(-\frac{v^2}{2} + \O\!\left(\frac{v^3}{\sqrt{n}}\right)\right) \frac{\mathrm{d}v}{\sqrt{n}} \sim \frac{1}{\sqrt{n}} \int_{-\infty}^\infty e^{-v^2/2}\dd{v} = \sqrt{\frac{2\pi}{n}}.
$$
Multiplying by the prefactor $n^{n+1} e^{-n}$ from \eqref{eq:shifted} completes the derivation.[^1]
:::

[^1]: Careful domination on $[-1, \infty)$ justifies exchanging the limit $n \to \infty$ with the integral via Lebesgue's dominated convergence theorem.
