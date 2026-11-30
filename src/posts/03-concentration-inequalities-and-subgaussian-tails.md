---
title: "Sub-Gaussian Tails and the Johnson–Lindenstrauss Lemma"
subtitle: "How exponential moment bounds preserve Euclidean geometry under random projections"
author: "Contributing Author"
date: "2026-09-14"
paperNumber: "No. 02"
abstract: "High-dimensional point clouds can be embedded into dramatically lower-dimensional spaces with negligible metric distortion. Behind this phenomenon lies a crisp chain of probabilistic estimates: the Chernoff method converts boundedness into quadratic exponential moment bounds, which sum cleanly over independent coordinates to yield sub-Gaussian concentration."
keywords: ["Concentration Inequalities", "Hoeffding", "Sub-Gaussian", "Random Projections"]
---

## 1. The Chernoff Mechanism

Suppose $X$ is a real-valued random variable with mean $\E[X] = 0$. Chebyshev's inequality yields $\P(X \ge t) \le \Var(X)/t^2$, an algebraic decay far too slow when taking union bounds over $\binom{N}{2}$ pairs of points. The **Chernoff bound** extracts exponential decay whenever the moment generating function $M_X(\lambda) = \E[e^{\lambda X}]$ is finite near zero:

\begin{equation}
\P(X \ge t) = \P\bigl(e^{\lambda X} \ge e^{\lambda t}\bigr) \le \inf_{\lambda > 0} e^{-\lambda t} \E\bigl[e^{\lambda X}\bigr].
\label{eq:chernoff}
\end{equation}

:::definition Sub-Gaussian Random Variable
A centered random variable $X$ ($\E[X] = 0$) is **sub-Gaussian with variance proxy $\sigma^2$**, written $X \in \operatorname{subG}(\sigma^2)$, if for every $\lambda \in \R$,
$$
\E\bigl[e^{\lambda X}\bigr] \le \exp\!\left(\frac{\lambda^2 \sigma^2}{2}\right).
$$
:::

Minimizing \eqref{eq:chernoff} over $\lambda > 0$ at $\lambda^\star = t / \sigma^2$ yields the Gaussian tail bound $\P(X \ge t) \le \exp\!\left(-t^2 / (2\sigma^2)\right)$. Crucially, if $X_1, \dots, X_m$ are independent with $X_i \in \operatorname{subG}(\sigma_i^2)$, then their sum satisfies $\sum_{i=1}^m X_i \in \operatorname{subG}\!\left(\sum_{i=1}^m \sigma_i^2\right)$ by multiplicativity of expectations.

## 2. Hoeffding's Lemma and Sub-Exponential Chi-Squared Tails

Bounded random variables are automatically sub-Gaussian, as established by Hoeffding's classical curvature estimate on the cumulant generating function $\psi(\lambda) = \log \E[e^{\lambda X}]$.

:::lemma Hoeffding's Lemma
Let $X$ be a random variable with $\E[X] = 0$ and $a \le X \le b$ almost surely. Then $X \in \operatorname{subG}\!\left(\frac{(b-a)^2}{4}\right)$, i.e.,
$$
\E\bigl[e^{\lambda X}\bigr] \le \exp\!\left(\frac{\lambda^2 (b-a)^2}{8}\right) \qquad \forall\, \lambda \in \R.
$$
:::

When projecting vectors onto a random $k$-dimensional subspace, however, we square Gaussian coordinates, encountering a $\chi^2_k$ distribution rather than a bounded sum. Although $Z^2 - 1$ (for $Z \sim \mathcal{N}(0,1)$) is *not* sub-Gaussian—its moment generating function blows up at $\lambda = 1/2$—it remains **sub-exponential** near $\lambda = 0$:

$$
\E\bigl[e^{\lambda(Z^2 - 1)}\bigr] = \frac{e^{-\lambda}}{\sqrt{1 - 2\lambda}} \le e^{2\lambda^2} \qquad \text{for } \abs{\lambda} \le \frac{1}{4}.
$$

Summing $k$ independent copies $Z_1, \dots, Z_k \stackrel{\text{i.i.d.}}{\sim} \mathcal{N}(0, 1)$ gives a two-sided Bernstein-type concentration bound for $Y = \frac{1}{k}\sum_{i=1}^k Z_i^2$:

\begin{equation}
\P\bigl(\abs{Y - 1} \ge \varepsilon\bigr) \le 2 \exp\!\left(-\frac{k\varepsilon^2}{8}\right) \qquad \forall\, \varepsilon \in (0, 1).
\label{eq:chi-sq-conc}
\end{equation}

## 3. Random Projections and Dimension Reduction

Let $G \in \R^{k \times d}$ have independent $\mathcal{N}(0, 1)$ entries, and define the scaled projection $\Pi = \frac{1}{\sqrt{k}} G$. For any fixed unit vector $u \in \R^d$ ($\norm{u}_2 = 1$), each coordinate $(Gu)_i = \inner{G_{i,\cdot}}{u}$ is distributed as $\mathcal{N}(0, \norm{u}_2^2) = \mathcal{N}(0, 1)$, and distinct rows are independent. Consequently,

$$
\norm{\Pi u}_2^2 = \frac{1}{k} \sum_{i=1}^k (Gu)_i^2 \stackrel{d}{=} \frac{1}{k}\sum_{i=1}^k Z_i^2.
$$

:::theorem Johnson–Lindenstrauss Lemma
Let $X = \{x_1, \dots, x_N\} \subset \R^d$ be a finite set of $N$ points and let $\varepsilon \in (0, 1)$. If
$$
k \ge \frac{24 \log N}{\varepsilon^2},
$$
then there exists a linear map $f : \R^d \to \R^k$ such that for all $1 \le i, j \le N$,
$$
(1 - \varepsilon)\norm{x_i - x_j}_2^2 \le \norm{f(x_i) - f(x_j)}_2^2 \le (1 + \varepsilon)\norm{x_i - x_j}_2^2.
$$
:::

:::proof
Apply \eqref{eq:chi-sq-conc} to each normalized difference vector $u_{ij} = \frac{x_i - x_j}{\norm{x_i - x_j}_2}$ ($i < j$). There are $\binom{N}{2} < \frac{N^2}{2}$ such pairs. By a union bound, the probability that $\Pi = \frac{1}{\sqrt{k}} G$ violates the distortion bound on at least one pair is bounded by
$$
\binom{N}{2} \cdot 2\exp\!\left(-\frac{k\varepsilon^2}{8}\right) < N^2 \exp\!\left(-\frac{k\varepsilon^2}{8}\right).
$$
Substituting $k \ge 24 \varepsilon^{-2} \log N$ makes the right-hand side at most $N^2 \cdot N^{-3} = N^{-1} < 1$ for $N \ge 2$. Therefore, a distortion-preserving linear map $f = \Pi$ exists with positive probability (in fact, with high probability).
:::

Remarkably, the target dimension $k = \O(\varepsilon^{-2} \log N)$ is completely independent of the ambient dimension $d$.
