---
title: "Variational Characterizations of Eigenvalues and the Courant–Fischer Theorem"
subtitle: "From Rayleigh quotients on finite-dimensional inner product spaces to compact self-adjoint operators"
author: "Contributing Author"
date: "2026-11-18"
paperNumber: "No. 04"
abstract: "The spectral theorem tells us that every real symmetric matrix admits an orthonormal eigenbasis. Yet computing eigenvalues from the characteristic polynomial conceals their geometric meaning and collapses numerically at high dimension. By recasting eigenvalues as stationary values of the Rayleigh quotient, the Courant–Fischer min-max principle yields immediate monotonicity bounds, interlacing inequalities, and a direct bridge to infinite-dimensional Hilbert spaces."
keywords: ["Spectral Theory", "Rayleigh Quotient", "Courant–Fischer", "Compact Operators"]
---

## 1. Introduction and Motivation

Let $(V, \inner{\cdot}{\cdot})$ be an $n$-dimensional real inner product space, and let $T : V \to V$ be a self-adjoint linear operator—that is, $\inner{Tu}{v} = \inner{u}{Tv}$ for all $u, v \in V$. In any orthonormal basis, $T$ is represented by a real symmetric matrix $A = A^\top \in \R^{n \times n}$. By the spectral theorem, $A$ admits $n$ real eigenvalues ordered with multiplicity as

\begin{equation}
\lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_n,
\label{eq:ordered-eigs}
\end{equation}

together with corresponding orthonormal eigenvectors $q_1, q_2, \dots, q_n \in \R^n$.

Algebraically, the numbers in \eqref{eq:ordered-eigs} are the roots of $\det(\lambda I - A) = 0$. Analytically, however, polynomial roots depend subtly on matrix entries, whereas *variational* characterizations are robust under perturbation and require no determinant expansion.[^1]

## 2. The Rayleigh Quotient

:::definition Rayleigh Quotient
For a self-adjoint matrix $A \in \R^{n \times n}$ and any nonzero vector $x \in \R^n \setminus \{0\}$, the **Rayleigh quotient** is the scalar-valued functional
$$
R_A(x) = \frac{\inner{x}{Ax}}{\inner{x}{x}} = \frac{x^\top A x}{\norm{x}_2^2}.
\label{eq:rayleigh}
$$
:::

Because $R_A(\alpha x) = R_A(x)$ for every $\alpha \neq 0$, the functional $R_A$ is completely determined by its restriction to the unit sphere $\mathbb{S}^{n-1} = \{x \in \R^n : \norm{x}_2 = 1\}$. Compactness of $\mathbb{S}^{n-1}$ guarantees that $R_A$ attains both its global maximum and global minimum.

Expanding $x = \sum_{i=1}^n c_i q_i$ in the orthonormal eigenbasis $\{q_i\}_{i=1}^n$, with $\sum_{i=1}^n c_i^2 = \norm{x}_2^2$, yields a convex combination of eigenvalues:

\begin{align}
R_A(x) &= \frac{\inner{\sum_{i=1}^n c_i q_i}{\sum_{j=1}^n c_j \lambda_j q_j}}{\sum_{i=1}^n c_i^2} \nonumber \\
&= \frac{\sum_{i=1}^n \lambda_i c_i^2}{\sum_{i=1}^n c_i^2} \in [\lambda_n, \lambda_1].
\label{eq:convex-rayleigh}
\end{align}

From \eqref{eq:convex-rayleigh}, equality $R_A(x) = \lambda_1$ holds whenever $x$ lies in the leading eigenspace $\ker(A - \lambda_1 I)$. More subtly, the gradient of $R_A$ on $\R^n \setminus \{0\}$ is

$$
\nabla R_A(x) = \frac{2}{\norm{x}_2^2}\bigl(Ax - R_A(x)\,x\bigr),
$$

which vanishes if and only if $x$ is an eigenvector of $A$ with eigenvalue $R_A(x)$. Every eigenvalue is therefore a critical value of $R_A$.

<figure class="latex-figure">
<svg viewBox="0 0 560 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rayleigh quotient level sets and stationary directions on the unit circle">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E3A8A" />
    </marker>
  </defs>
  <line x1="40" y1="105" x2="260" y2="105" stroke="currentColor" stroke-opacity="0.28" stroke-width="1" />
  <line x1="150" y1="15" x2="150" y2="195" stroke="currentColor" stroke-opacity="0.28" stroke-width="1" />
  <ellipse cx="150" cy="105" rx="82" ry="44" transform="rotate(-24 150 105)" fill="none" stroke="#9A3412" stroke-width="1.5" stroke-dasharray="4 3" />
  <circle cx="150" cy="105" r="62" fill="none" stroke="currentColor" stroke-opacity="0.7" stroke-width="1.4" />
  <line x1="150" y1="105" x2="207" y2="80" stroke="#1E3A8A" stroke-width="2" marker-end="url(#arrow)" />
  <line x1="150" y1="105" x2="175" y2="162" stroke="#1E3A8A" stroke-width="1.6" stroke-dasharray="3 2" marker-end="url(#arrow)" />
  <text x="214" y="76" font-family="Crimson Pro, serif" font-size="14" fill="#1E3A8A" font-style="italic">q₁ (max R)</text>
  <text x="180" y="176" font-family="Crimson Pro, serif" font-size="14" fill="#1E3A8A" font-style="italic">q₂ (min R)</text>
  <text x="58" y="34" font-family="Crimson Pro, serif" font-size="13" fill="#9A3412" font-style="italic">xᵀAx = c</text>
  <line x1="320" y1="165" x2="530" y2="165" stroke="currentColor" stroke-opacity="0.4" stroke-width="1" />
  <line x1="320" y1="30" x2="320" y2="165" stroke="currentColor" stroke-opacity="0.4" stroke-width="1" />
  <path d="M 325 140 Q 375 38 425 88 T 520 140" fill="none" stroke="#1E3A8A" stroke-width="2" />
  <circle cx="378" cy="70" r="3.5" fill="#9A3412" />
  <text x="366" y="55" font-family="Crimson Pro, serif" font-size="13" fill="#9A3412">λ₁</text>
  <text x="392" y="185" font-family="Crimson Pro, serif" font-size="13" fill="currentColor" opacity="0.8">θ along S¹</text>
  <text x="330" y="42" font-family="Crimson Pro, serif" font-size="13" fill="currentColor" opacity="0.8">R_A(θ)</text>
</svg>
<figcaption><strong>Figure 1.</strong> Left: Quadratic level set $x^\top A x = c$ tangent to the unit circle $\mathbb{S}^1$ along principal axes $q_1, q_2$. Right: Variation of $R_A(\theta)$ over the sphere.</figcaption>
</figure>

## 3. The Courant–Fischer Min-Max Theorem

How do we isolate an interior eigenvalue $\lambda_k$ without knowing $q_1, \dots, q_{k-1}$ in advance? The key insight of Courant and Fischer is to maximize over a $k$-dimensional subspace first, and then minimize across all subspaces of dimension $k$.

:::theorem Courant–Fischer–Weyl Min-Max Principle
Let $A \in \R^{n \times n}$ be symmetric with eigenvalues $\lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_n$. For each $k \in \{1, \dots, n\}$,
\begin{equation}
\lambda_k = \max_{\dim(W) = k} \min_{\substack{x \in W \\ x \neq 0}} R_A(x) = \min_{\dim(U) = n - k + 1} \max_{\substack{x \in U \\ x \neq 0}} R_A(x),
\label{eq:courant-fischer}
\end{equation}
where $W$ and $U$ range over linear subspaces of $\R^n$.
:::

:::proof
We prove the first equality in \eqref{eq:courant-fischer}; the second follows symmetrically by considering $-A$. Let $\{q_1, \dots, q_n\}$ be an orthonormal eigenbasis corresponding to $\lambda_1 \ge \dots \ge \lambda_n$.

First, take $W_0 = \operatorname{span}\{q_1, \dots, q_k\}$, which has $\dim(W_0) = k$. Any nonzero $x = \sum_{i=1}^k c_i q_i \in W_0$ satisfies
$$
R_A(x) = \frac{\sum_{i=1}^k \lambda_i c_i^2}{\sum_{i=1}^k c_i^2} \ge \lambda_k,
$$
with equality when $x = q_k$. Hence the outer maximum is at least $\lambda_k$.

Conversely, let $W \subseteq \R^n$ be *any* $k$-dimensional subspace, and set $V_{k} = \operatorname{span}\{q_k, q_{k+1}, \dots, q_n\}$, which has dimension $n - k + 1$. By the Grassmann dimension formula,
$$
\dim(W \cap V_k) = \dim(W) + \dim(V_k) - \dim(W + V_k) \ge k + (n - k + 1) - n = 1.
$$
Thus there exists a nonzero vector $y \in W \cap V_k$. Writing $y = \sum_{i=k}^n c_i q_i$, we obtain
$$
\min_{\substack{x \in W \\ x \neq 0}} R_A(x) \le R_A(y) = \frac{\sum_{i=k}^n \lambda_i c_i^2}{\sum_{i=k}^n c_i^2} \le \lambda_k.
$$
Taking the maximum over all $k$-dimensional subspaces $W$ completes the proof.
:::

## 4. Consequences: Weyl Perturbation & Interlacing

An immediate payoff of \eqref{eq:courant-fischer} is **Weyl's inequality**, which bounds how far eigenvalues can drift under symmetric perturbation $E = E^\top$:

$$
\abs{\lambda_k(A + E) - \lambda_k(A)} \le \norm{E}_2 \qquad \forall\, k \in \{1, \dots, n\}.
$$

Even more concretely, consider deleting the last row and column of a $3 \times 3$ symmetric matrix:

$$
A = \begin{bmatrix}
4 & 1 & -1 \\
1 & 2 & 0 \\
-1 & 0 & 3
\end{bmatrix},
\qquad
A_{2\times 2} = \begin{bmatrix}
4 & 1 \\
1 & 2
\end{bmatrix}.
$$

If $\mu_1 \ge \mu_2$ denote the eigenvalues of the principal submatrix $A_{2\times 2}$, restricting the Rayleigh quotient to $W \subseteq \R^2 \times \{0\}$ enforces **Cauchy interlacing**:

| Spectrum | $\lambda_1$ | $\mu_1$ | $\lambda_2$ | $\mu_2$ | $\lambda_3$ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Exact / Numerical | $4.732$ | $4.414$ | $2.843$ | $1.586$ | $1.425$ |
| Interlacing Position | Upper bound | Interlaced | Interior | Interlaced | Lower bound |

Observe that $\lambda_1 \ge \mu_1 \ge \lambda_2 \ge \mu_2 \ge \lambda_3$ holds without a single explicit root computation.

## 5. Extension to Compact Self-Adjoint Operators

Does \eqref{eq:courant-fischer} survive when $\dim(\H) = \infty$? On an infinite-dimensional separable Hilbert space $\H$, a bounded self-adjoint operator need not have eigenvalues at all—its spectrum may be purely continuous, as with the multiplication operator $(Mf)(x) = xf(x)$ on $L^2([0,1])$.

However, if $K : \H \to \H$ is **compact** and self-adjoint, the spectral barrier vanishes above zero. For positive eigenvalues $\lambda_1 \ge \lambda_2 \ge \dots > 0$, the exact same dimension-counting argument holds:

$$
\lambda_k = \max_{\substack{W \subset \H \\ \dim(W) = k}} \min_{\substack{x \in W \\ x \neq 0}} \frac{\inner{x}{Kx}}{\norm{x}^2},
$$

and $\lambda_k \to 0$ as $k \to \infty$.[^2] This finite-dimensional approximation property underpins everything from Sturm–Liouville boundary value problems to kernel principal component analysis in modern statistical learning.

[^1]: See R. Bhatia, *Matrix Analysis* (Springer, 1997), Chapter III, for a comprehensive treatment of majorization and variational inequalities.
[^2]: In the non-compact setting, the infimum of the essential spectrum replaces $0$ as the threshold below which the min-max principle can only detect $\sigma_{\mathrm{ess}}(T)$.
