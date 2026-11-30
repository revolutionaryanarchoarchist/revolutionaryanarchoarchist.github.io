---
title: "Cauchy's Residue Theorem and Oscillatory Improper Integrals"
subtitle: "Contour deformation, Jordan's lemma, and exact evaluation of Fourier integrals"
author: "Contributing Author"
date: "2026-10-29"
paperNumber: "No. 03"
abstract: "Real improper integrals containing oscillatory factors resist elementary antiderivatives. Lifting the integrand into the complex plane converts analytic obstructions—poles and branch cuts—into algebraic bookkeeping via Laurent coefficients. We review the residue theorem, establish Jordan's estimate for exponential decay on upper-half-plane semicircles, and evaluate a classical family of Fourier transforms."
keywords: ["Residue Theorem", "Contour Integration", "Jordan Lemma", "Laurent Series"]
---

## 1. Isolated Singularities and Residues

Let $\Omega \subseteq \C$ be an open domain, and suppose $f : \Omega \setminus \{z_0\} \to \C$ is holomorphic on a punctured disk $D'(z_0, r) = \{z \in \C : 0 < \abs{z - z_0} < r\}$. Then $f$ admits a unique **Laurent expansion** converging uniformly on compact subsets of $D'(z_0, r)$:

\begin{equation}
f(z) = \sum_{n=-\infty}^{\infty} a_n (z - z_0)^n, \qquad a_n = \frac{1}{2\pi i} \oint_{\abs{\zeta - z_0} = \rho} \frac{f(\zeta)}{(\zeta - z_0)^{n+1}}\dd{\zeta},
\label{eq:laurent}
\end{equation}

for any $0 < \rho < r$. Every positive-power term $(z - z_0)^n$ ($n \ge 0$) is entire and integrates to zero around closed curves; every negative-power term $(z - z_0)^{-m}$ ($m \ge 2$) possesses a global primitive $(1-m)^{-1}(z - z_0)^{1-m}$. Only the $n = -1$ coefficient survives integration.

:::definition Residue
The **residue** of $f$ at an isolated singularity $z_0$ is the coefficient $a_{-1}$ in \eqref{eq:laurent}, denoted $\operatorname{Res}(f, z_0)$. In particular, if $z_0$ is a pole of order $m \ge 1$, then
$$
\operatorname{Res}(f, z_0) = \frac{1}{(m-1)!} \lim_{z \to z_0} \frac{\mathrm{d}^{m-1}}{\mathrm{d}z^{m-1}}\Bigl[(z - z_0)^m f(z)\Bigr].
$$
:::

:::theorem Cauchy's Residue Theorem
Let $\Omega \subseteq \C$ be simply connected, and let $S = \{z_1, \dots, z_N\} \subset \Omega$ be a finite set. If $f$ is holomorphic on $\Omega \setminus S$ and $\gamma$ is a positively oriented simple closed piecewise-$C^1$ curve in $\Omega \setminus S$ enclosing $S$, then
\begin{equation}
\oint_{\gamma} f(z)\dd{z} = 2\pi i \sum_{k=1}^N \operatorname{Res}(f, z_k).
\label{eq:residue-thm}
\end{equation}
:::

## 2. Jordan's Lemma for Exponential Kernels

Consider evaluating a Fourier-type real integral of the form $\int_{-\infty}^{\infty} g(x) e^{iax}\dd{x}$ with $a > 0$. On a semicircle $C_R = \{R e^{i\theta} : 0 \le \theta \le \pi\}$, standard $ML$-estimation fails when $g(z) = \O(1/\abs{z})$, because the arc length $\pi R$ cancels $1/R$. The exponential factor $e^{iaz}$, however, supplies an extra decay mechanism in the upper half-plane.

:::lemma Jordan's Lemma
Let $g$ be continuous on $\{z \in \C : \operatorname{Im}(z) \ge 0, \abs{z} \ge R_0\}$ and satisfy $M_R := \sup_{\theta \in [0,\pi]} \abs{g(R e^{i\theta})} \to 0$ as $R \to \infty$. Then for every $a > 0$,
$$
\lim_{R \to \infty} \int_{C_R} g(z) e^{iaz}\dd{z} = 0.
$$
:::

:::proof
Parametrizing $z = R e^{i\theta}$ for $\theta \in [0, \pi]$ gives $\dd{z} = i R e^{i\theta}\dd{\theta}$ and $\abs{e^{iaz}} = e^{-a R \sin\theta}$. Using the concavity bound $\sin\theta \ge \frac{2}{\pi}\theta$ on $[0, \pi/2]$ and symmetry about $\theta = \pi/2$, we estimate:
\begin{align*}
\abs{\int_{C_R} g(z) e^{iaz}\dd{z}} &\le R M_R \int_0^\pi e^{-a R \sin\theta}\dd{\theta} \\
&= 2 R M_R \int_0^{\pi/2} e^{-a R \sin\theta}\dd{\theta} \\
&\le 2 R M_R \int_0^{\pi/2} e^{-2a R \theta / \pi}\dd{\theta} \\
&= \frac{\pi M_R}{a}\bigl(1 - e^{-aR}\bigr) \xrightarrow{R \to \infty} 0.
\end{align*}
:::

<figure class="latex-figure">
<svg viewBox="0 0 540 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Upper half-plane semicircular contour Gamma_R enclosing pole ib">
  <defs>
    <marker id="c-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E3A8A" />
    </marker>
  </defs>
  <line x1="40" y1="162" x2="500" y2="162" stroke="currentColor" stroke-opacity="0.35" stroke-width="1" />
  <line x1="270" y1="16" x2="270" y2="188" stroke="currentColor" stroke-opacity="0.35" stroke-width="1" />
  <path d="M 120 162 A 150 150 0 0 1 420 162" fill="rgba(30, 58, 138, 0.05)" stroke="#1E3A8A" stroke-width="2" />
  <line x1="120" y1="162" x2="420" y2="162" stroke="#1E3A8A" stroke-width="2" marker-mid="url(#c-arrow)" />
  <line x1="210" y1="162" x2="220" y2="162" stroke="#1E3A8A" stroke-width="2" marker-end="url(#c-arrow)" />
  <path d="M 381 61 A 150 150 0 0 0 368 49" fill="none" stroke="#1E3A8A" stroke-width="2" marker-end="url(#c-arrow)" />
  <circle cx="270" cy="86" r="4" fill="#9A3412" />
  <text x="280" y="89" font-family="Crimson Pro, serif" font-size="15" fill="#9A3412" font-style="italic">z = ib</text>
  <text x="108" y="180" font-family="Crimson Pro, serif" font-size="14" fill="currentColor">-R</text>
  <text x="415" y="180" font-family="Crimson Pro, serif" font-size="14" fill="currentColor">+R</text>
  <text x="382" y="48" font-family="Crimson Pro, serif" font-size="15" fill="#1E3A8A" font-style="italic">C_R</text>
  <text x="452" y="155" font-family="Crimson Pro, serif" font-size="13" fill="currentColor" opacity="0.7">Re(z)</text>
  <text x="278" y="26" font-family="Crimson Pro, serif" font-size="13" fill="currentColor" opacity="0.7">Im(z)</text>
</svg>
<figcaption><strong>Figure 1.</strong> Closed upper half-plane contour $\Gamma_R = [-R, R] \cup C_R$ enclosing the simple pole $z = ib$ for $R > b > 0$.</figcaption>
</figure>

## 3. Worked Application: The Screened Cosine Integral

Let $a \in \R$ and $b > 0$. We seek the closed form of

$$
I(a, b) = \int_{-\infty}^{\infty} \frac{\cos(ax)}{x^2 + b^2}\dd{x}.
$$

Because $I(-a, b) = I(a, b)$, assume without loss of generality that $a \ge 0$. Observe that $\cos(ax) = \operatorname{Re}(e^{iax})$, so we introduce the meromorphic function

$$
f(z) = \frac{e^{iaz}}{z^2 + b^2} = \frac{e^{iaz}}{(z - ib)(z + ib)}.
$$

For $R > b$, the contour $\Gamma_R = [-R, R] \cup C_R$ encloses a single simple pole at $z = ib$ (while $z = -ib$ lies in the lower half-plane). Its residue is

$$
\operatorname{Res}(f, ib) = \lim_{z \to ib} (z - ib) \frac{e^{iaz}}{(z - ib)(z + ib)} = \frac{e^{ia(ib)}}{2ib} = \frac{e^{-ab}}{2ib}.
$$

By Cauchy's residue theorem \eqref{eq:residue-thm},

$$
\int_{-R}^{R} \frac{e^{iax}}{x^2 + b^2}\dd{x} + \int_{C_R} \frac{e^{iaz}}{z^2 + b^2}\dd{z} = 2\pi i \cdot \frac{e^{-ab}}{2ib} = \frac{\pi e^{-ab}}{b}.
$$

When $a > 0$, Jordan's lemma drives the $C_R$ integral to zero since $M_R = \frac{1}{R^2 - b^2} \to 0$. When $a = 0$, the direct $ML$-estimate $\frac{\pi R}{R^2 - b^2} \to 0$ suffices. Taking real parts in the limit $R \to \infty$ gives the symmetric formula

\begin{equation}
\int_{-\infty}^{\infty} \frac{\cos(ax)}{x^2 + b^2}\dd{x} = \frac{\pi}{b} e^{-\abs{a}b}, \qquad (a \in \R,\; b > 0).
\label{eq:screened-cosine}
\end{equation}

Notice that \eqref{eq:screened-cosine} is not even differentiable with respect to $a$ at $a = 0$: the cusp $\abs{a}$ reflects the $1/x^2$ algebraic decay of the Cauchy/Lorentzian density $(x^2 + b^2)^{-1}$.
