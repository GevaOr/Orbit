# Contributing to Orbit

Thank you for your interest in contributing to Orbit! We welcome contributions from everyone.

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## How Can I Contribute?

### Reporting Bugs

- **Search existing issues** before creating a new one
- **Include steps to reproduce** the bug
- **Provide screenshots** if applicable
- **Specify browser/OS** where the bug occurs

### Suggesting Enhancements

- **Search existing issues** for similar suggestions
- **Describe the use case** clearly
- **Explain why** this enhancement would be useful

### Pull Requests

1. **Fork the repository** and create your branch from `main`
2. **Install dependencies**: `npm install`
3. **Run tests**: `npm test` (ensure all tests pass)
4. **Make your changes** with clear commit messages
5. **Update tests** if you add new functionality
6. **Run linter**: `npm run lint`
7. **Submit your PR** with a descriptive title

## Development Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/orbit.git
cd orbit

# Install dependencies
npm install

# Run development server
npm run dev

# Run tests
npm test
```

## Coding Standards

- **TypeScript**: Use strict typing
- **React**: Follow React best practices
- **Tailwind**: Use utility classes consistently
- **Zustand**: Keep store actions focused
- **Tests**: Maintain high test coverage

## Commit Messages

Use conventional commits:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Formatting, missing semicolons, etc.
- `refactor`: Code changes that neither fix bugs nor add features
- `perf`: Performance improvements
- `test`: Adding or updating tests
- `chore`: Changes to build process or tools

Example: `feat: add dark mode toggle button`

## Testing

- **All tests must pass** before submitting a PR
- **Add tests** for new functionality
- **Update tests** if behavior changes
- **Test edge cases** and error conditions

## Documentation

- **Update README.md** if you change functionality
- **Add comments** for complex logic
- **Keep docs up-to-date**

## Recognition

All contributors will be recognized in the project's CONTRIBUTORS file and release notes.

## Questions?

Ask in the [Discussions](https://github.com/yourusername/orbit/discussions) section!

Thank you for contributing to Orbit! 🚀